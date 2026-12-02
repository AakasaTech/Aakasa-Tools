'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Checkbox, CopyButton } from '@aakasa/ui';
import { convertMarkdownToHtml, type MarkdownConvertResult } from '../markdown-to-html/utils/markdownConvert';
import { getChangelogHints, sortNewestFirst } from './utils/changelogHints';
import {
  buildChangelogMarkdown,
  CHANGELOG_CATEGORIES,
  createVersionEntry,
  STANDARD_INTRO,
  type ChangelogCategory,
  type VersionEntry,
} from './utils/generateChangelog';
import { parseExistingChangelog } from './utils/parseChangelog';

type EditorVersion = VersionEntry & { id: number };
type ViewMode = 'preview' | 'markdown';

const EMPTY_PREVIEW: MarkdownConvertResult = { rawHtml: '', sanitizedHtml: '' };

const PREVIEW_CLASSES = [
  '[&_h1]:mb-3 [&_h1]:mt-5 [&_h1]:text-2xl [&_h1]:font-bold [&_h1:first-child]:mt-0',
  '[&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-bold',
  '[&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:text-lg [&_h3]:font-semibold',
  '[&_p]:my-2 [&_p]:leading-relaxed',
  '[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-0.5',
  '[&_a]:text-accent [&_a]:underline',
  '[&_strong]:font-semibold [&_em]:italic',
  '[&_code]:rounded [&_code]:bg-ink/10 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em] dark:[&_code]:bg-paper/10',
  '[&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-ink/5 [&_pre]:p-3 dark:[&_pre]:bg-paper/5',
].join(' ');

const INPUT_CLASSES =
  'w-full min-w-0 rounded-md border border-ink/10 bg-paper px-2 py-1.5 text-sm text-ink outline-none focus:border-accent disabled:opacity-50 dark:border-paper/10 dark:bg-ink dark:text-paper';
const TEXTAREA_CLASSES =
  'w-full resize-y rounded-md border border-ink/10 bg-paper p-2 font-mono text-sm text-ink outline-none focus:border-accent dark:border-paper/10 dark:bg-ink dark:text-paper';

function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function countEntries(version: VersionEntry): number {
  return CHANGELOG_CATEGORIES.reduce(
    (total, category) => total + version.categories[category].filter((entry) => entry.trim() !== '').length,
    0,
  );
}

export function ChangelogGenerator() {
  const nextId = useRef(2);
  const [versions, setVersions] = useState<EditorVersion[]>(() => [
    {
      ...createVersionEntry({ unreleased: true }),
      id: 1,
      categories: { Added: [''], Changed: [], Deprecated: [], Removed: [], Fixed: [], Security: [] },
    },
  ]);
  const [intro, setIntro] = useState(STANDARD_INTRO);
  const [extraReferences, setExtraReferences] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('preview');
  const [preview, setPreview] = useState<MarkdownConvertResult>(EMPTY_PREVIEW);

  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');

  const markdown = useMemo(
    () => buildChangelogMarkdown(versions, intro, extraReferences.split('\n')),
    [versions, intro, extraReferences],
  );
  const hints = useMemo(() => getChangelogHints(versions), [versions]);
  const importResult = useMemo(() => (importText.trim() === '' ? null : parseExistingChangelog(importText)), [importText]);

  // DOMPurify.sanitize silently no-ops without a `window` (i.e. during SSR), so
  // the conversion must run in an effect — see markdown-to-html's converter.
  useEffect(() => {
    setPreview(convertMarkdownToHtml(markdown, { gfm: true, breaks: false }));
  }, [markdown]);

  function newId(): number {
    nextId.current += 1;
    return nextId.current;
  }

  function updateVersion(id: number, patch: Partial<VersionEntry>) {
    setVersions((current) => current.map((version) => (version.id === id ? { ...version, ...patch } : version)));
  }

  function setEntries(id: number, category: ChangelogCategory, entries: string[]) {
    setVersions((current) =>
      current.map((version) =>
        version.id === id ? { ...version, categories: { ...version.categories, [category]: entries } } : version,
      ),
    );
  }

  function moveVersion(id: number, direction: -1 | 1) {
    setVersions((current) => {
      const index = current.findIndex((version) => version.id === id);
      const target = index + direction;
      const item = current[index];
      const swap = current[target];
      if (!item || !swap) {
        return current;
      }
      const next = [...current];
      next[index] = swap;
      next[target] = item;
      return next;
    });
  }

  function addVersion(unreleased: boolean) {
    // New versions go on top: a changelog is newest-first.
    setVersions((current) => [{ ...createVersionEntry({ unreleased }), id: newId() }, ...current]);
  }

  function toggleUnreleased(version: EditorVersion, unreleased: boolean) {
    // Releasing an in-progress version: default the date to today (editable).
    updateVersion(version.id, {
      unreleased,
      date: !unreleased && version.date === '' ? todayIso() : version.date,
    });
  }

  function loadImport() {
    if (!importResult || 'error' in importResult) {
      return;
    }
    setVersions(importResult.versions.map((version) => ({ ...version, id: newId() })));
    setIntro(importResult.intro ?? '');
    setExtraReferences((importResult.extraReferences ?? []).join('\n'));
    setImportText('');
    setImportOpen(false);
  }

  function keepAsFreeform() {
    // Fallback when the structure can't be read: the pasted text becomes the
    // freeform intro block and nothing is guessed.
    setVersions([]);
    setIntro(importText.trim());
    setExtraReferences('');
    setImportText('');
    setImportOpen(false);
  }

  function handleDownload() {
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'CHANGELOG.md';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border border-ink/10 p-3 dark:border-paper/10">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-expanded={importOpen} onClick={() => setImportOpen((open) => !open)}>
            {importOpen ? 'Close import' : 'Import existing CHANGELOG.md'}
          </Button>
          <span className="text-xs text-ink/50 dark:text-paper/50">
            Paste a Keep a Changelog file to keep editing it and add a new version on top.
          </span>
        </div>

        {importOpen && (
          <div className="mt-3 flex flex-col gap-2">
            <label htmlFor="changelog-import" className="text-sm text-ink/70 dark:text-paper/70">
              Paste your existing CHANGELOG.md
            </label>
            <textarea
              id="changelog-import"
              value={importText}
              onChange={(event) => setImportText(event.target.value)}
              rows={10}
              spellCheck={false}
              wrap="off"
              placeholder={'# Changelog\n\n## [1.0.0] - 2024-01-31\n\n### Added\n\n- First release'}
              className={`${TEXTAREA_CLASSES} whitespace-pre`}
            />

            {importResult && 'error' in importResult && (
              <div role="alert" className="rounded-md border-y border-r border-l-4 border-l-danger border-ink/10 p-3 text-sm dark:border-paper/10">
                <p className="font-medium text-ink dark:text-paper">This doesn&apos;t look like a Keep a Changelog file the editor can read safely.</p>
                <p className="mt-1 text-ink/80 dark:text-paper/80">{importResult.error}</p>
                <p className="mt-2 text-xs text-ink/60 dark:text-paper/60">
                  Nothing was changed. Rather than guess, you can keep your text as one freeform block: it replaces the intro
                  and clears the versions, and any versions you add will appear below it.
                </p>
                <div className="mt-2">
                  <Button variant="secondary" size="sm" onClick={keepAsFreeform}>
                    Keep as freeform text
                  </Button>
                </div>
              </div>
            )}

            {importResult && !('error' in importResult) && (
              <div className="rounded-md border-y border-r border-l-4 border-l-success border-ink/10 p-3 text-sm dark:border-paper/10">
                <p className="font-medium text-ink dark:text-paper" data-testid="import-summary">
                  Found {importResult.versions.length} version{importResult.versions.length === 1 ? '' : 's'} and{' '}
                  {importResult.versions.reduce((total, version) => total + countEntries(version), 0)} entries.
                </p>
                {importResult.notes.length > 0 && (
                  <ul className="mt-1 list-disc pl-5 text-xs text-ink/70 dark:text-paper/70">
                    {importResult.notes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-xs text-ink/60 dark:text-paper/60">Loading replaces what is currently in the editor.</p>
                <div className="mt-2">
                  <Button variant="primary" size="sm" onClick={loadImport}>
                    Load into editor
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="changelog-intro" className="text-sm font-medium text-ink dark:text-paper">
                Intro (optional)
              </label>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" onClick={() => setIntro(STANDARD_INTRO)}>
                  Standard intro
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setIntro('')} disabled={intro === ''}>
                  Clear
                </Button>
              </div>
            </div>
            <textarea
              id="changelog-intro"
              value={intro}
              onChange={(event) => setIntro(event.target.value)}
              rows={5}
              spellCheck
              placeholder="A short note about the format or versioning used. Markdown is fine."
              className={TEXTAREA_CLASSES}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => addVersion(false)}>
              + Add version
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => addVersion(true)}
              disabled={versions.some((version) => version.unreleased)}
            >
              + Add Unreleased
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setVersions((current) => sortNewestFirst(current))}
              disabled={versions.length < 2}
              title="Unreleased first, then dated versions newest to oldest, then undated ones"
            >
              Sort newest first
            </Button>
          </div>

          {hints.overall.length > 0 && (
            <ul className="flex flex-col gap-1 rounded-md bg-ink/5 p-2 text-xs text-ink/70 dark:bg-paper/10 dark:text-paper/70">
              {hints.overall.map((hint) => (
                <li key={hint}>Hint: {hint}</li>
              ))}
            </ul>
          )}

          {versions.length === 0 && (
            <p className="text-sm text-ink/40 dark:text-paper/40">No versions yet — add one above.</p>
          )}

          {versions.map((version, index) => (
            <VersionCard
              key={version.id}
              version={version}
              hints={hints.perVersion[index] ?? []}
              isFirst={index === 0}
              isLast={index === versions.length - 1}
              onChange={(patch) => updateVersion(version.id, patch)}
              onToggleUnreleased={(unreleased) => toggleUnreleased(version, unreleased)}
              onSetEntries={(category, entries) => setEntries(version.id, category, entries)}
              onMove={(direction) => moveVersion(version.id, direction)}
              onRemove={() => setVersions((current) => current.filter((candidate) => candidate.id !== version.id))}
            />
          ))}

          {extraReferences.trim() !== '' && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="changelog-extra-refs" className="text-sm font-medium text-ink dark:text-paper">
                Other link references (kept as-is at the bottom)
              </label>
              <textarea
                id="changelog-extra-refs"
                value={extraReferences}
                onChange={(event) => setExtraReferences(event.target.value)}
                rows={4}
                spellCheck={false}
                wrap="off"
                className={`${TEXTAREA_CLASSES} whitespace-pre`}
              />
              <p className="text-xs text-ink/50 dark:text-paper/50">
                Imported link definitions that aren&apos;t version links, such as <span className="font-mono">[@name]: https://…</span>
                . Entries that mention them keep working.
              </p>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex gap-1 self-start rounded-md bg-ink/5 p-1 dark:bg-paper/10">
            <ViewModeButton active={viewMode === 'preview'} onClick={() => setViewMode('preview')}>
              Preview
            </ViewModeButton>
            <ViewModeButton active={viewMode === 'markdown'} onClick={() => setViewMode('markdown')}>
              Markdown source
            </ViewModeButton>
          </div>

          {viewMode === 'preview' ? (
            <div
              className={`h-[40rem] w-full overflow-auto rounded-md border border-ink/10 bg-paper p-4 text-sm text-ink dark:border-paper/10 dark:bg-ink dark:text-paper ${PREVIEW_CLASSES}`}
              dangerouslySetInnerHTML={{ __html: preview.sanitizedHtml }}
            />
          ) : (
            <textarea
              value={markdown}
              readOnly
              spellCheck={false}
              aria-label="Generated CHANGELOG.md markdown"
              className="h-[40rem] w-full resize-y rounded-md border border-ink/10 bg-paper p-3 font-mono text-sm text-ink outline-none dark:border-paper/10 dark:bg-ink dark:text-paper"
            />
          )}

          <div className="flex items-center gap-2">
            <CopyButton value={markdown} />
            <Button variant="secondary" size="sm" onClick={handleDownload}>
              Download CHANGELOG.md
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ViewModeButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
        active ? 'bg-paper text-ink shadow-sm dark:bg-ink dark:text-paper' : 'text-ink/60 hover:text-ink dark:text-paper/60 dark:hover:text-paper'
      }`}
    >
      {children}
    </button>
  );
}

interface VersionCardProps {
  version: EditorVersion;
  hints: string[];
  isFirst: boolean;
  isLast: boolean;
  onChange: (patch: Partial<VersionEntry>) => void;
  onToggleUnreleased: (unreleased: boolean) => void;
  onSetEntries: (category: ChangelogCategory, entries: string[]) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}

function VersionCard({ version, hints, isFirst, isLast, onChange, onToggleUnreleased, onSetEntries, onMove, onRemove }: VersionCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const entryCount = countEntries(version);
  const title = version.unreleased ? 'Unreleased' : version.version.trim() || 'New version';

  return (
    <section
      aria-label={`Version ${title}`}
      className="flex flex-col gap-3 rounded-lg border border-ink/10 p-3 dark:border-paper/10"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          aria-expanded={!collapsed}
          className="flex-1 truncate text-left text-sm font-semibold text-ink dark:text-paper"
        >
          <span aria-hidden="true">{collapsed ? '▸' : '▾'} </span>
          {title}
          <span className="ml-2 text-xs font-normal text-ink/50 dark:text-paper/50">
            {entryCount} {entryCount === 1 ? 'entry' : 'entries'}
          </span>
        </button>
        <Button variant="ghost" size="sm" onClick={() => onMove(-1)} disabled={isFirst} aria-label="Move version up">
          ↑
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onMove(1)} disabled={isLast} aria-label="Move version down">
          ↓
        </Button>
        <Button variant="ghost" size="sm" onClick={onRemove} aria-label="Remove version">
          ✕
        </Button>
      </div>

      {!collapsed && (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={version.unreleased ? '' : version.version}
              onChange={(event) => onChange({ version: event.target.value })}
              disabled={version.unreleased}
              aria-label="Version number"
              placeholder={version.unreleased ? 'Unreleased' : '1.2.0'}
              autoComplete="off"
              spellCheck={false}
              className={`${INPUT_CLASSES} font-mono`}
            />
            <input
              type="date"
              value={version.unreleased ? '' : version.date}
              onChange={(event) => onChange({ date: event.target.value })}
              disabled={version.unreleased}
              aria-label="Release date"
              className={INPUT_CLASSES}
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Checkbox
              label="Unreleased (in progress)"
              checked={version.unreleased}
              onChange={(event) => onToggleUnreleased(event.target.checked)}
            />
            <Checkbox
              label="Yanked"
              checked={version.yanked && !version.unreleased}
              disabled={version.unreleased}
              onChange={(event) => onChange({ yanked: event.target.checked })}
            />
          </div>
          <input
            type="text"
            value={version.link}
            onChange={(event) => onChange({ link: event.target.value })}
            aria-label="Link for this version (optional)"
            placeholder="Link for this version, e.g. a compare or release URL (optional)"
            autoComplete="off"
            spellCheck={false}
            className={`${INPUT_CLASSES} text-xs`}
          />

          {hints.length > 0 && (
            <ul className="flex flex-col gap-0.5 text-xs text-ink/60 dark:text-paper/60">
              {hints.map((hint) => (
                <li key={hint}>Hint: {hint}</li>
              ))}
            </ul>
          )}

          <div className="flex flex-col gap-2">
            {CHANGELOG_CATEGORIES.map((category) => {
              const entries = version.categories[category];
              return (
                <div key={category} className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-ink dark:text-paper">{category}</h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onSetEntries(category, [...entries, ''])}
                      aria-label={`Add ${category} entry`}
                    >
                      + Add
                    </Button>
                    {entries.length === 0 && (
                      <span className="text-xs text-ink/40 dark:text-paper/40">Left out of the file while empty</span>
                    )}
                  </div>
                  {entries.map((entry, entryIndex) => (
                    <div key={entryIndex} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={entry}
                        onChange={(event) => {
                          const next = [...entries];
                          next[entryIndex] = event.target.value;
                          onSetEntries(category, next);
                        }}
                        aria-label={`${category} entry ${entryIndex + 1}`}
                        placeholder="What changed?"
                        autoComplete="off"
                        className={INPUT_CLASSES}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onSetEntries(category, entries.filter((_, position) => position !== entryIndex))}
                        aria-label={`Remove ${category} entry ${entryIndex + 1}`}
                      >
                        ✕
                      </Button>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
