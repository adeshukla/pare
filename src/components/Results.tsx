import { useMemo, useState, type ReactNode } from 'react';
import { t } from '../i18n';
import { note } from '../lib/notes';
import { download, mainOutput } from '../lib/emit';
import { bytes, reduction } from '../lib/format';
import { locationRemoved, measure, type Row } from '../lib/optimize';
import { Compare } from './Compare';
import { FORMAT_LABEL } from '../lib/settings';
import { formatSsim } from '../lib/ssim';
import { FileThumb, Icon, Ticker } from './Visuals';

/**
 * The report. Law 5 shapes every number on this screen:
 *
 *   - "After" is what a visitor downloads, not the sum of everything emitted.
 *     For an image that is the smallest full-width variant; for a split font the
 *     first slice; for text the smallest transport encoding. Summing every file
 *     would understate the win, and quoting the smallest thumbnail would invent
 *     one nobody experiences.
 *   - Percentages round down.
 *   - Anything skipped says so, in the same table, in a sentence.
 */

/**
 * Light colouring for HTML and CSS snippets. Spans only: the text inside the
 * <pre> is exactly the snippet, character for character, so what is copied and
 * what is read are the same.
 */
function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  const token = /(<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/)|(<\/?[a-zA-Z][\w-]*|\/?>)|([\w-:@]+)(?==)|("[^"]*")|(@[\w-]+)/g;
  let last = 0;
  let key = 0;
  for (const m of code.matchAll(token)) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const [text, comment, tag, attr, string, at] = m;
    const cls = comment
      ? 'text-muted italic'
      : tag
        ? 'text-accent'
        : attr
          ? 'text-accent-2'
          : string
            ? 'text-saved'
            : at
              ? 'text-accent'
              : '';
    out.push(
      <span key={key++} className={cls}>
        {text}
      </span>,
    );
    last = m.index + text.length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}

function Snippet({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="well relative overflow-hidden">
      <div className="flex items-center justify-between border-b border-rule px-4 py-2">
        <span className="flex gap-1.5" aria-hidden="true">
          <i className="size-2.5 rounded-full bg-[#ff5f57]" />
          <i className="size-2.5 rounded-full bg-[#febc2e]" />
          <i className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
        <button onClick={() => void copy()} className="btn btn-sm">
          <span key={String(copied)} className="pop inline-flex">
            <Icon name={copied ? 'check' : 'copy'} size={14} />
          </span>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {/* Focusable, so a keyboard can scroll a long line into view. */}
      <pre tabIndex={0} aria-label="Snippet" className="overflow-x-auto p-4 font-mono text-xs leading-relaxed">
        <code>{highlight(code)}</code>
      </pre>
    </div>
  );
}

/** Full-width output per format beside the original, as bars. */
function FormatBars({ row }: { row: Row }) {
  const outcome = row.outcome;
  if (!outcome || outcome.skipped) return null;
  const full = outcome.variants.filter((v) => v.width === outcome.naturalWidth);
  if (full.length === 0) return null;
  const items = [
    { label: 'Original', bytes: outcome.bytesBefore, original: true, ssim: undefined, quality: undefined },
    ...full.map((v) => ({
      label: v.format === 'fallback' ? 'Re-encoded' : FORMAT_LABEL[v.format],
      bytes: v.bytes.byteLength,
      original: false,
      ssim: v.ssim,
      quality: v.quality,
    })),
  ];
  const max = Math.max(...items.map((i) => i.bytes));
  return (
    <div className="grid gap-2" aria-label="Size of each format at full width">
      {items.map((item, i) => (
        <div key={item.label} className="grid grid-cols-[84px_minmax(0,1fr)_72px] items-center sm:grid-cols-[84px_minmax(0,1fr)_72px_128px] gap-3 text-xs">
          <span className="text-muted">{item.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-rule">
            <i
              className="block h-full origin-left rounded-full"
              style={{
                width: `${Math.max(1.5, (item.bytes / max) * 100)}%`,
                background: item.original
                  ? 'var(--color-muted)'
                  : 'linear-gradient(90deg, var(--color-saved), color-mix(in srgb, var(--color-saved) 60%, var(--color-accent)))',
                animation: `grow-x 0.9s var(--ease-out-expo) ${i * 0.08}s both`,
              }}
            />
          </span>
          <span className="tnum text-right">{bytes(item.bytes)}</span>
          <span
            className="tnum hidden truncate text-muted sm:block"
            title="SSIM: this file, decoded, compared with the original at the same size. 1 means identical."
          >
            {item.ssim !== undefined && <>similarity {formatSsim(item.ssim)}</>}
            {item.quality !== undefined && <> · q{item.quality}</>}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Save and, where the system offers it, Share the row's main file (ADR-036).
 * On a phone these are the way out: a zip lands in Downloads, unopened, while a
 * shared photo goes straight to the chat or form it was made for.
 */
function FileActions({ row }: { row: Row }) {
  const file = useMemo(() => mainOutput(row), [row]);
  if (!file) return null;
  const shareable = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  return (
    <span className="mt-1.5 flex flex-wrap gap-1.5">
      <button onClick={() => download(file, file.name)} className="btn btn-sm" aria-label={t.saveFile(file.name)}>
        <Icon name="download" size={13} />
        {t.save}
      </button>
      {shareable && (
        <button
          onClick={() =>
            void navigator.share({ files: [file] }).catch(() => {
              // Dismissed, or the target refused it; the Save button still works.
            })
          }
          className="btn btn-sm"
          aria-label={t.shareFile(file.name)}
        >
          <Icon name="share" size={13} />
          {t.share}
        </button>
      )}
    </span>
  );
}

function FileRow({ row, index }: { row: Row; index: number }) {
  const [open, setOpen] = useState(false);
  const { before, after, detail } = measure(row);
  const cut = after === undefined ? 0 : reduction(before, after);

  const skipped = row.outcome?.skipped ?? row.font?.skipped ?? row.text?.skipped;
  const warnings = [
    ...(row.outcome?.warnings ?? []),
    ...(row.font?.warnings ?? []),
    ...(row.text?.warnings ?? []),
  ];

  const emitted =
    row.outcome?.variants.reduce((n, v) => n + v.bytes.byteLength, 0) ??
    row.font?.slices.reduce((n, s) => n + s.bytes.byteLength, 0);

  const status = row.state === 'queued' ? t.waiting : row.state === 'running' ? row.label : note(detail);

  return (
    <>
      <tr
        className={`rise border-b border-rule transition-colors hover:bg-[color-mix(in_srgb,var(--color-raised)_70%,transparent)] ${open ? 'bg-raised/60' : ''}`}
        style={{ ['--i' as string]: Math.min(index, 12) }}
      >
        <td className="py-3 pr-3 pl-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="relative flex-none overflow-hidden rounded-[10px]">
              <FileThumb asset={row.asset} />
              {row.state === 'running' && <i aria-hidden="true" className="scan-beam" />}
            </span>
            <div className="min-w-0">
              {row.snippet ? (
                <button
                  onClick={() => setOpen(!open)}
                  className="group flex max-w-full items-center gap-1.5 text-left font-mono text-[13px] font-medium break-all hover:text-accent"
                  aria-expanded={open}
                >
                  {row.asset.path}
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className={`flex-none text-muted transition-transform duration-300 group-hover:text-accent ${open ? 'rotate-180' : ''}`}
                  >
                    <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              ) : (
                <span className="block font-mono text-[13px] font-medium break-all">{row.asset.path}</span>
              )}
              <span className="mt-0.5 block text-xs text-muted">{status}</span>
              {row.state === 'done' && after !== undefined && cut > 0 && (
                <span className="size-bar" aria-hidden="true">
                  <i style={{ width: `${Math.max(2, (after / before) * 100)}%` }} />
                </span>
              )}
              {locationRemoved(row) && (
                <span className="chip mt-1.5 text-[11px]" title={t.locationTitle}>
                  <Icon name="shield" size={12} className="text-saved" />
                  {t.locationRemoved}
                </span>
              )}
              {row.state === 'done' && <FileActions row={row} />}
            </div>
          </div>
        </td>
        <td className="tnum hidden py-3 pr-3 text-right text-muted sm:table-cell">{bytes(before)}</td>
        <td className="tnum py-3 pr-3 text-right font-medium">
          {row.state === 'done' ? (
            after === undefined ? (
              '—'
            ) : (
              // Counts down from the old size to the new one; the final figure is what screen readers get.
              <Ticker from={before} to={after} format={bytes} />
            )
          ) : (
            ''
          )}
        </td>
        <td className="py-3 pr-3 text-right">
          {row.state === 'running' && (
            <span className="progress ml-auto block w-full max-w-24" role="progressbar" aria-label={row.asset.path + ' progress'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(row.progress * 100)}>
              <i style={{ width: `${Math.max(4, row.progress * 100)}%` }} />
            </span>
          )}
          {row.state === 'queued' && <span className="ml-auto block h-1.5 w-full max-w-24 rounded-full bg-rule" />}
          {row.state === 'done' && cut > 0 && <span className="pill-saved pop">{t.smaller(cut)}</span>}
          {row.state === 'done' && cut === 0 && <span className="text-xs text-muted">{t.noChange}</span>}
        </td>
      </tr>

      {skipped && (
        <tr className="border-b border-rule">
          <td colSpan={4} className="px-3 pb-3 text-xs text-warn">
            {note(skipped)}
          </td>
        </tr>
      )}

      {warnings.length > 0 && (
        <tr className="border-b border-rule">
          <td colSpan={4} className="px-3 pb-3 text-xs text-warn">
            {warnings.map((w, i) => (
              <p key={i}>{note(w)}</p>
            ))}
          </td>
        </tr>
      )}

      {open && row.snippet && (
        <tr className="border-b border-rule bg-raised/60">
          <td colSpan={4} className="rise px-3 pt-1 pb-5">
            <div className="grid min-w-0 grid-cols-1 gap-5">
              {row.outcome && !row.outcome.skipped && (
                <>
                  <FormatBars row={row} />
                  <Compare original={row.asset.bytes} mime={row.asset.mime} outcome={row.outcome} />
                </>
              )}
              <Snippet code={row.snippet} />
              {emitted !== undefined && (
                <p className="-mt-2 text-xs text-muted">
                  {(row.outcome?.variants.length ?? row.font?.slices.length ?? 0)} files emitted,{' '}
                  {bytes(emitted)} in total. A visitor downloads one of them.
                  {row.outcome?.placeholder &&
                    ' The inline placeholder adds ' +
                      bytes(row.outcome.placeholder.length) +
                      ' to your HTML.'}
                </p>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export function Results({ rows }: { rows: Row[] }) {
  return (
    <div className="card mt-4 overflow-hidden">
      {/* Fixed layout: an auto table sizes columns to their longest unbreakable
          content, and one expanded snippet (a ThumbHash data URI is a single
          long line) once stretched this table to 31,000px. */}
      <table className="w-full table-fixed text-sm">
        <thead>
          <tr className="border-b border-rule text-left text-xs text-muted">
            <th className="py-2.5 pr-3 pl-3 font-medium">{t.colFile}</th>
            <th className="hidden w-[17%] py-2.5 pr-3 text-right font-medium sm:table-cell">{t.colBefore}</th>
            <th className="w-[22%] sm:w-[17%] py-2.5 pr-3 text-right font-medium">{t.colAfter}</th>
            <th className="w-[28%] sm:w-[22%] py-2.5 pr-3 text-right font-medium">{t.colChange}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <FileRow key={row.asset.path} row={row} index={i} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
