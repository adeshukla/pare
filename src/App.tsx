import { useCallback, useEffect, useMemo, useState } from 'react';
import { Controls, type Present } from './components/Controls';
import { DropZone } from './components/DropZone';
import {
  FolderControls,
  FolderSummary,
  FolderWarnings,
  SiteFiles,
  VerificationReport,
  Verifying,
} from './components/FolderPanel';
import { Faq, Features, Steps } from './components/Hero';
import { Results } from './components/Results';
import { FilesSavings } from './components/Savings';
import { UnusedCss } from './components/UnusedCss';
import { Backdrop, Icon, Logo, ThemeToggle, Toast } from './components/Visuals';
import { diagnostic } from './lib/diagnostic';
import { savingsReport, type ReportEntry } from './lib/share-report';
import { buildZip, download, outputFiles, zipToBlob } from './lib/emit';
import { usePersistent } from './lib/persist';
import { canSaveToFolder, saveToFolder } from './lib/save-folder';
import { registerOffline } from './offline';
import {
  distFiles,
  FOLDER_DEFAULTS,
  optimizeFolder,
  toVirtual,
  verificationInputs,
  type FolderResult,
  type FolderSettings,
} from './lib/folder';
import { isTextKind, measure, newRow, optimizeAssets, summarise, type Row, type Settings } from './lib/optimize';
import { poolSize, warmUp } from './lib/pool';
import { DEFAULTS, FONT_DEFAULTS, TEXT_DEFAULTS } from './lib/settings';
import type { Asset } from './lib/types';
import { verify, type VerifyReport } from './lib/verify';
import { lang, t } from './i18n';
import { homePath, TASKS, taskCopy, taskPath } from './tasks';
import { LanguagePicker } from './components/LanguagePicker';

/** Set on a task page's <html> by scripts/make-task-pages.mjs (ADR-035). */
const TASK = TASKS.find((t) => t.slug === document.documentElement.dataset.task);
/** The task's words in this page's language (ADR-041). */
const COPY = TASK && taskCopy(TASK, lang);

/** Firefox runs the WASM codecs several times slower than Chromium or WebKit (ADR-047). */
const SLOW_ENGINE = /Firefox\//.test(navigator.userAgent);

const INITIAL: Settings = {
  image: { ...DEFAULTS, ...TASK?.image },
  font: FONT_DEFAULTS,
  text: TEXT_DEFAULTS,
};

type Mode = 'files' | 'site';

export default function App() {
  const [rows, setRows] = useState<Row[]>([]);
  const [settings, setSettings] = usePersistent<Settings>(
    // Each task page remembers its own choices, so one never overrides another.
    // The home page's key moved when its default became "same format" (ADR-050):
    // every earlier visit stored the old default, which would otherwise stick.
    TASK ? 'pare:settings:' + TASK.slug : 'pare:settings:v2',
    INITIAL,
  );
  const [folderSettings, setFolderSettings] = usePersistent<FolderSettings>(
    'pare:site-settings',
    FOLDER_DEFAULTS,
  );
  const [heicDrop, setHeicDrop] = useState(false);
  // What actually runs: a HEIC-only drop starts from the HEIC-to-JPG settings
  // unless the visitor has already moved off the default output.
  const effective = useMemo<Settings>(() => {
    const heic = TASKS.find((x) => x.slug === 'heic-to-jpg');
    return heicDrop && heic && settings.image.output === DEFAULTS.output
      ? { ...settings, image: { ...settings.image, ...heic.image } }
      : settings;
  }, [heicDrop, settings]);
  const [offline, setOffline] = useState(false);
  const [mode, setMode] = useState<Mode>('files');
  const [running, setRunning] = useState(false);
  const [ran, setRan] = useState(false);
  const [note, setNote] = useState('');
  const [folder, setFolder] = useState<FolderResult>();
  const [verification, setVerification] = useState<VerifyReport>();
  const [toast, setToast] = useState<{ id: number; text: string }>();
  /** Set by the sample button: run as soon as the rows are in. */
  const [autostart, setAutostart] = useState(false);

  useEffect(() => {
    void registerOffline().then(setOffline);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(undefined), 2400);
    return () => clearTimeout(t);
  }, [toast]);
  const say = (text: string) => setToast({ id: Date.now(), text });

  const present: Present = useMemo(
    () => ({
      image: rows.some((r) => r.asset.kind === 'image'),
      font: rows.some((r) => r.asset.kind === 'font'),
      text: rows.some((r) => isTextKind(r.asset.kind)),
      // The biggest photo-like image: the one whose cost a slider most changes.
      sample: rows
        .map((r) => r.asset)
        .filter((a) => a.kind === 'image' && a.mime !== 'image/gif')
        .sort((a, b) => b.bytes.byteLength - a.bytes.byteLength)[0],
    }),
    [rows],
  );

  const pages = rows.filter((r) => r.asset.kind === 'html').length;
  const templates = rows.filter((r) => r.asset.kind === 'template').length;
  const siteParts = t.siteParts(pages, templates);
  const workable = rows.filter(
    (r) => r.asset.kind === 'image' || r.asset.kind === 'font' || isTextKind(r.asset.kind),
  ).length;

  const report = useMemo(() => summarise(rows), [rows]);
  const finished = rows.filter((r) => r.state === 'done').length;
  const counts = useMemo(() => {
    const images = rows.filter((r) => r.asset.kind === 'image').length;
    const fonts = rows.filter((r) => r.asset.kind === 'font').length;
    const code = rows.filter((r) => isTextKind(r.asset.kind)).length;
    return (
      [
        [images, 'image'],
        [fonts, 'font'],
        [code, 'code'],
        [rows.length - images - fonts - code, 'other'],
      ] as const
    )
      .filter(([n]) => n > 0)
      .map(([n, kind]) => t.kindCount(n, kind));
  }, [rows]);

  const accept = useCallback((assets: Asset[], notesIn: string[] = [], start = false) => {
    let notes = notesIn;
    if (assets.length === 0) {
      setNote(notes.join(' ') || t.nothingReadable);
      return;
    }
    // A drop of only HEIC photos is a conversion job, not a responsive set. It
    // runs as the HEIC-to-JPG page does, for this drop only: the visitor's saved
    // settings are not touched (see `effective`).
    const heicDrop = !TASK && assets.every((x) => x.mime === 'image/heic');
    setHeicDrop(heicDrop);
    if (heicDrop) notes = [...notes, t.heicNote];
    setNote(notes.join(' '));
    setRan(false);
    setFolder(undefined);
    setVerification(undefined);
    setRows(assets.map(newRow));
    setAutostart(start);

    // Start loading the image encoders now, while the settings are read.
    const images = assets.filter((a) => a.kind === 'image');
    if (images.length > 0) {
      const kinds = ['avif', 'webp'];
      if (images.some((a) => a.mime === 'image/jpeg' || a.mime === 'image/heic')) kinds.push('jpeg');
      if (images.some((a) => a.mime === 'image/png' || a.mime === 'image/bmp' || a.mime === 'image/gif')) kinds.push('png');
      // As many workers as the run will keep busy; a lone image is split by
      // format and width (ADR-032), so it uses several.
      warmUp(kinds, images.length < poolSize ? images.length * 9 : poolSize);
    }

    // A drop containing pages is a site; that is what folder mode is for.
    // A WordPress theme has templates and no .html at all; it is still a site.
    setMode(assets.some((a) => a.kind === 'html' || a.kind === 'template') ? 'site' : 'files');
  }, []);

  async function runFiles() {
    // Progress reaches here on a different channel from results, so a late
    // progress report can arrive after a file has finished. It must not
    // un-finish it - Firefox does deliver them in that order.
    const update = (index: number, patch: Partial<Row>) =>
      setRows((prev) =>
        prev.map((r, i) =>
          i !== index ? r : r.state === 'done' && patch.state !== 'done' ? r : { ...r, ...patch },
        ),
      );
    const done = await optimizeAssets(
      rows.map((r) => r.asset),
      effective,
      update,
    );
    setRows(done);
  }

  async function runSite(overrides?: Partial<FolderSettings>) {
    const active = { ...folderSettings, ...overrides };
    if (overrides) setFolderSettings(active);
    setVerification(undefined);

    const assets = rows.map((r) => r.asset);
    const result = await optimizeFolder(
      assets,
      settings,
      active,
      (path, ratio, label) =>
        setRows((prev) =>
          prev.map((r) =>
            // As in runFiles: a late progress report never un-finishes a file.
            r.asset.path === path && r.state !== 'done'
              ? { ...r, state: ratio >= 1 ? 'done' : 'running', progress: ratio, label }
              : r,
          ),
        ),
      setNote,
    );
    setFolder(result);
    setRows((prev) => prev.map((r) => ({ ...r, state: 'done', progress: 1, label: '' })));

    const { before, after } = verificationInputs(assets, result);
    setNote('Rendering every page before and after…');
    const checked = await verify(before, after, result.pages, (_, label) =>
      setNote('Rendering every page before and after, at three widths — ' + label + ' done…'),
    );
    setNote('');
    setVerification(checked);
  }

  async function go(overrides?: Partial<FolderSettings>) {
    setRunning(true);
    setNote('');
    // A second run starts from nothing, so its progress counts from zero.
    setRows((prev) => prev.map((r) => newRow(r.asset)));
    setRan(false);
    setFolder(undefined);
    try {
      if (mode === 'site') await runSite(overrides);
      else await runFiles();
      setRan(true);
    } finally {
      setRunning(false);
    }
  }

  useEffect(() => {
    if (!autostart || running || rows.length === 0) return;
    // After this render commits; go() reads this render's rows and mode.
    queueMicrotask(() => {
      setAutostart(false);
      void go();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autostart, rows]);

  async function copyDiagnostic() {
    const text = diagnostic({ rows, settings: effective, folderSettings, mode, folder, verification });
    try {
      await navigator.clipboard.writeText(text);
      say('Copied. Paste it into your report - it holds no file names or contents.');
    } catch {
      say('Copying was refused by the browser.');
    }
  }

  /** A before-and-after page to hand on (audit item 12). */
  function downloadReport() {
    const entries: ReportEntry[] =
      mode === 'site' && folder
        ? folder.files
            .filter((f) => !f.siblingOf)
            .map((f) => ({ name: f.path, before: f.bytesBefore, after: f.bytesServed ?? f.bytes.byteLength, note: f.skipped }))
        : rows.map((r) => {
            const m = measure(r);
            return { name: r.asset.path, before: m.before, after: m.after ?? m.before, note: m.detail };
          });
    const html = savingsReport(entries, mode === 'site' ? 'Whole site' : 'Files');
    download(new Blob([html], { type: 'text/html' }), 'pare-report.html');
  }

  function downloadSite() {
    if (!folder) return;
    download(zipToBlob(distFiles(folder)), 'pare-site.zip');
  }

  async function save(files: Record<string, Uint8Array>) {
    try {
      const result = await saveToFolder(files, (done, total) =>
        setNote(`Saving ${done} of ${total} files…`),
      );
      if ('refused' in result) {
        setNote(result.refused);
      } else {
        setNote('');
        say(`Saved ${result.written} file${result.written === 1 ? '' : 's'} to the folder you chose`);
      }
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return;
      setNote('Could not write to that folder. Nothing in it was changed; the zip download still works.');
    }
  }

  function startOver() {
    setRows([]);
    setRan(false);
    setFolder(undefined);
    setVerification(undefined);
    setNote('');
  }

  const snippetCount = rows.filter((r) => r.snippet).length;
  async function copyAllSnippets() {
    const all = rows
      .filter((r) => r.snippet)
      .map((r) => r.snippet)
      .join('\n\n');
    await navigator.clipboard.writeText(all);
    say(snippetCount === 1 ? 'Snippet copied' : `${snippetCount} snippets copied`);
  }

  const verified = verification?.passed === true;
  const verifying = running && mode === 'site' && folder !== undefined && !verification;
  const started = rows.length > 0;

  const runLabel = running ? t.working : mode === 'site' ? t.optimizeSite : t.optimizeFiles(workable);

  return (
    <>
      <Backdrop />

      <header className="sticky top-0 z-40 border-b border-transparent bg-paper/70 backdrop-blur-xl supports-[backdrop-filter]:bg-paper/60">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button onClick={startOver} className="rounded-lg" aria-label={t.backToStart}>
            <Logo />
          </button>
          <div className="flex items-center gap-2">
            <span className="chip hidden sm:inline-flex">
              <Icon name="shield" size={13} className="text-saved" />
              {t.privacyChip}
            </span>
            {offline && (
              <span className="chip pop hidden sm:inline-flex">
                <Icon name="offline" size={13} className="text-accent" />
                {t.worksOffline}
              </span>
            )}
            <LanguagePicker />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pt-10 pb-16 sm:px-6 sm:pt-16">
        {/* One top-level heading always, for screen readers and outlines; the
            visible one is part of the landing page. */}
        {started && <h1 className="sr-only">{t.srOptimize}</h1>}
        {!started && (
          <section className="mx-auto max-w-3xl text-center">
            <p className="rise chip mx-auto" style={{ ['--i' as string]: 0 }}>
              <Icon name="sparkle" size={13} className="text-accent" />
              {COPY ? t.taskChip : t.heroChip}
            </p>
            <h1
              className="rise mt-5 font-[family-name:var(--font-display)] text-5xl leading-[1.02] font-bold tracking-[-0.035em] sm:text-7xl"
              style={{ ['--i' as string]: 0 }}
            >
              {(COPY?.heading ?? t.heroHeading)[0]}{' '}
              <span className="gradient-text">{(COPY?.heading ?? t.heroHeading)[1]}</span>
            </h1>
            <p className="rise mx-auto mt-5 max-w-xl text-lg text-muted" style={{ ['--i' as string]: 1 }}>
              {COPY?.lede ?? t.heroLede}
            </p>
          </section>
        )}

        <div className={started ? '' : 'mx-auto mt-10 max-w-3xl'}>
          <DropZone onAssets={accept} compact={started} />
        </div>

        {/* Always in the tree, so screen readers hear each change of status. */}
        <p role="status" aria-live="polite" className="mt-4 text-center text-sm text-muted empty:hidden">
          {verifying ? '' : note}
        </p>

        {started && SLOW_ENGINE && rows.some((r) => r.asset.kind === 'image') && (
          <p className="mt-2 text-center text-sm text-muted">{t.slowBrowser}</p>
        )}

        {!started && (
          <>
            <Features />
            <Steps />
            <Faq />
          </>
        )}

        {started && (
          <>
            {(pages > 0 || templates > 0) && (
              <div className="rise mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t.whatToDo}>
                {(
                  [
                    ['site', t.modeSite(siteParts), templates > 0 ? t.modeSiteHintTemplates : t.modeSiteHint, 'layers'],
                    ['files', t.modeFiles, t.modeFilesHint, 'image'],
                  ] as const
                ).map(([value, label, hint, icon]) => (
                  <label
                    key={value}
                    className={`card relative flex cursor-pointer gap-3 p-4 transition-all duration-300 ${
                      mode === value
                        ? 'border-accent ring-4 ring-[color-mix(in_srgb,var(--color-accent)_15%,transparent)]'
                        : 'hover:-translate-y-0.5'
                    }`}
                  >
                    <input
                      type="radio"
                      name="mode"
                      checked={mode === value}
                      disabled={running}
                      onChange={() => {
                        setMode(value);
                        setRan(false);
                      }}
                      className="mt-1 size-4 accent-[var(--color-accent)]"
                    />
                    <span>
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        <Icon name={icon} size={15} className="text-accent" />
                        {label}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted">{hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}

            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
              <aside className="grid gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:pr-1 lg:pb-4">
                {mode === 'site' ? (
                  <FolderControls
                    templated={templates > 0}
                    settings={folderSettings}
                    onChange={setFolderSettings}
                    disabled={running}
                  />
                ) : (
                  <Controls
                    settings={effective}
                    onChange={(next) => {
                      setHeicDrop(false);
                      setSettings(next);
                    }}
                    disabled={running}
                    present={present}
                  />
                )}
              </aside>

              <div className="order-first min-w-0 lg:order-none">
                <section className="card rise overflow-hidden" aria-label="Run" style={{ ['--i' as string]: 1 }}>
                  <div className="flex flex-wrap items-center gap-4 p-5">
                    <button
                      onClick={() => void go()}
                      disabled={running || (mode === 'files' && workable === 0)}
                      className="btn btn-primary btn-lg w-full sm:w-auto"
                    >
                      {running ? (
                        <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />
                      ) : (
                        <Icon name="sparkle" size={18} />
                      )}
                      {runLabel}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap gap-1.5">
                        {counts.map((label) => (
                          <span key={label} className="chip tnum">
                            {label}
                          </span>
                        ))}
                      </p>
                      <p className="mt-1.5 text-xs text-muted">
                        {t.dropped(rows.length, poolSize)}
                      </p>
                    </div>
                    {!running && (
                      <button onClick={startOver} className="btn btn-ghost btn-sm">
                        <Icon name="refresh" size={14} />
                        {t.startOver}
                      </button>
                    )}
                  </div>
                  {running && (
                    <div className="border-t border-rule px-5 py-3">
                      <div className="flex items-center justify-between text-xs text-muted">
                        <span>{verifying ? t.checkingPages : t.optimizing}</span>
                        <span className="tnum">{t.doneOf(finished, rows.length)}</span>
                      </div>
                      <span
                        className="progress mt-2 block"
                        role="progressbar"
                        aria-label={t.filesFinished}
                        aria-valuemin={0}
                        aria-valuemax={rows.length}
                        aria-valuenow={finished}
                      >
                        <i style={{ width: `${Math.max(3, (finished / Math.max(1, rows.length)) * 100)}%` }} />
                      </span>
                    </div>
                  )}
                </section>

                {mode === 'site' && running && !verifying && <SiteFiles rows={rows} />}
                {verifying && <Verifying note={note} />}

                {ran && mode === 'site' && folder && (
                  <>
                    <FolderSummary result={folder} />
                    {verification && (
                      <VerificationReport
                        report={verification}
                        settings={folderSettings}
                        onRetry={(overrides) => void go(overrides)}
                      />
                    )}
                    {verified && (
                      <div className="card rise mt-4 flex flex-wrap items-center gap-3 p-5">
                        <button onClick={downloadSite} className="btn btn-primary">
                          <Icon name="download" size={16} />
                          Download site
                        </button>
                        {canSaveToFolder() && (
                          <button onClick={() => folder && void save(distFiles(folder))} className="btn">
                            <Icon name="folder" size={16} />
                            {t.saveToFolder}
                          </button>
                        )}
                        <button onClick={downloadReport} className="btn">
                          <Icon name="layers" size={16} />
                          {t.savingsReport}
                        </button>
                        <p className="basis-full text-xs text-muted">
                          Upload the contents in place of your folder. Your original files are
                          untouched.
                        </p>
                      </div>
                    )}
                    <FolderWarnings result={folder} />
                    <SiteFiles rows={rows} result={folder} />
                    {folder.pages.length > 0 && (
                      <UnusedCss files={toVirtual(rows.map((r) => r.asset))} pages={folder.pages} />
                    )}
                  </>
                )}

                {ran && mode === 'files' && (
                  <FilesSavings report={report}>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        onClick={() => download(buildZip(rows), 'pare-output.zip')}
                        className="btn btn-primary"
                      >
                        <Icon name="download" size={16} />
                        {t.downloadZip}
                      </button>
                      {canSaveToFolder() && (
                        <button onClick={() => void save(outputFiles(rows))} className="btn">
                          <Icon name="folder" size={16} />
                          {t.saveToFolder}
                        </button>
                      )}
                      <button onClick={downloadReport} className="btn">
                        <Icon name="layers" size={16} />
                        {t.savingsReport}
                      </button>
                      {snippetCount > 0 && (
                        <button onClick={() => void copyAllSnippets()} className="btn">
                          <Icon name="copy" size={16} />
                          {snippetCount === 1 ? t.copySnippet : t.copyAllSnippets(snippetCount)}
                        </button>
                      )}
                    </div>
                    <p className="mt-3 text-xs text-muted">{t.zipNote}</p>
                    {/* ADR-041: notes about each file are not translated yet, and say so. */}
                    {lang !== 'en' && <p className="mt-1 text-xs text-muted">{t.englishNote}</p>}
                  </FilesSavings>
                )}

                {mode === 'files' && <Results rows={rows} />}
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-muted sm:px-6">
          <Logo />
          <nav aria-label={t.tools} className="flex flex-wrap gap-x-4 gap-y-1">
            {TASK && (
              <a href={homePath(lang)} className="hover:text-ink">
                {t.everything}
              </a>
            )}
            {TASKS.filter((task) => task !== TASK).map((task) => (
              <a key={task.slug} href={taskPath(task, lang)} className="hover:text-ink">
                {taskCopy(task, lang).name}
              </a>
            ))}
          </nav>
          <p>
            {t.noUpload}
            {offline && t.offlineNote}
          </p>
          <button onClick={() => void copyDiagnostic()} className="cursor-pointer underline-offset-4 hover:text-ink hover:underline">
            {t.bugReport}
          </button>
        </div>
      </footer>

      <Toast toast={toast} />
    </>
  );
}
