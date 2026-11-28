/**
 * User-facing knobs for the image pipeline. Every one of these is a toggle in the
 * UI — AGENTS.md Law 4: every destructive step is switchable and reversible.
 */

export type OutputFormat = 'avif' | 'webp' | 'fallback';

export type ImageSettings = {
  /** Resize ladder, in CSS pixels. Editable. Widths above the source are dropped. */
  widths: number[];
  /** Which encoders run. `fallback` is the safe original-format output. */
  formats: Record<OutputFormat, boolean>;
  /** 1–100. Higher is bigger and better. Per format, because the scales differ. */
  quality: Record<OutputFormat, number>;
  /**
   * Null: the quality sliders decide. A number: each lossy format instead gets
   * the lowest quality whose output scores at least this SSIM against the
   * original (ADR-049), so every image gets the setting its content needs.
   */
  fidelity: number | null;
  /** Remove EXIF / XMP / comments. ICC colour profiles are always preserved. */
  stripMetadata: boolean;
  /** Emit a ThumbHash placeholder per image. */
  thumbhash: boolean;
  /** Goes straight into the `sizes` attribute of the generated snippet. */
  sizes: string;
  /** Emit `loading="lazy" decoding="async"` on the `<img>`. */
  lazy: boolean;
  /**
   * Internal, never shown or saved: this job encodes only every `count`th
   * width, starting at `index`, largest first. Lets one big image spread
   * across idle workers. See optimizeAssets.
   */
  slice?: { index: number; count: number };
  /**
   * 'same' (the default, ADR-050) gives each image back in its own format at
   * its own size, just smaller: one file, same name. 'responsive' makes every
   * width on the ladder; 'single' makes one size, for "I just want this
   * 800px wide" or a square thumbnail.
   */
  output: 'same' | 'responsive' | 'single' | 'target' | 'icons';
  /**
   * For output 'same' (ADR-051): images wider than this are scaled down to it,
   * keeping their shape. Null keeps every image at its own size. Never enlarges.
   */
  maxWidth: number | null;
  /** For output 'target': every file must come out at or under this many KB. */
  targetKb: number;
  /**
   * For output 'target': an exact size as well, as forms ask for ("200×230 px,
   * under 50 KB"). Both set: the centre is cropped to that shape. Then only
   * quality moves - the size stays what was asked for.
   */
  targetSize: { width: number | null; height: number | null };
  single: {
    width: number | null;
    height: number | null;
    /** contain: fit inside the box. cover: fill it exactly, cropping the centre. */
    fit: 'contain' | 'cover';
  };
};

export const DEFAULT_WIDTHS = [400, 800, 1200, 1600, 2400];

export const DEFAULTS: ImageSettings = {
  widths: DEFAULT_WIDTHS,
  formats: { avif: true, webp: true, fallback: true },
  // AVIF's quality scale is not WebP's and neither is JPEG's. These are the
  // visually-comparable points, not the same number three times.
  quality: { avif: 50, webp: 75, fallback: 75 },
  fidelity: null,
  stripMetadata: true,
  thumbhash: true,
  sizes: '(max-width: 768px) 100vw, 50vw',
  lazy: true,
  output: 'same',
  maxWidth: 1920,
  targetKb: 100,
  targetSize: { width: null, height: null },
  single: { width: 1200, height: null, fit: 'contain' },
};

/** Which encoder the "same format" output (ADR-050) uses for a source type. */
export const sameFormatOf = (mime: string): OutputFormat =>
  mime === 'image/webp' ? 'webp' : mime === 'image/avif' ? 'avif' : 'fallback';

export const FORMAT_LABEL: Record<OutputFormat, string> = {
  avif: 'AVIF',
  webp: 'WebP',
  fallback: 'Original format',
};

/* ------------------------------------------------------------------ *
 * Phase 2 - fonts
 * ------------------------------------------------------------------ */

/**
 * `split` is the default because it deletes nothing: every glyph the font had
 * still exists, spread across files the browser fetches only when a page needs
 * that script.
 *
 * `used` genuinely removes glyphs, and a static scan cannot see text that comes
 * from a database or from JavaScript. It is the same failure mode that keeps CSS
 * purging out of scope, so it is opt-in and it warns. See ADR-011.
 */
export type SubsetMode = 'split' | 'used' | 'keep';

export type FontSettings = {
  mode: SubsetMode;
  /** Extra characters to guarantee, on top of anything found by scanning. */
  extraText: string;
  /** `font-display` in the generated @font-face. */
  display: 'swap' | 'optional' | 'fallback' | 'block' | 'auto';
  preload: boolean;
  /** Also write WOFF 1.0 for browsers older than WOFF2 (Safari 11 and earlier). */
  woff: boolean;
};

export const FONT_DEFAULTS: FontSettings = {
  mode: 'split',
  extraText: '',
  display: 'swap',
  preload: true,
  woff: false,
};

/* ------------------------------------------------------------------ *
 * Phase 3 - text
 * ------------------------------------------------------------------ */

export type TextSettings = {
  css: boolean;
  js: boolean;
  html: boolean;
  svg: boolean;
  /** JSON and web app manifests: whitespace outside strings only. ADR-038. */
  json: boolean;
  /** Sitemaps and feeds: indentation between tags only. ADR-038. */
  xml: boolean;
  /** Emit .gz siblings, built with the native CompressionStream. */
  gzip: boolean;
  /** Emit .br siblings. Costs a WASM download on first use. */
  brotli: boolean;
  /** Minimum browser versions handed to Lightning CSS. */
  target: TargetPreset;
  /**
   * How hard JavaScript is minified. ADR-028.
   *   safe      whitespace and syntax only - no name is ever changed
   *   balanced  also shortens local names; globals are never touched (default)
   *   max       balanced plus a second pass with Terser
   *
   * CSSO was tried as a second CSS pass and rejected for silently deleting
   * at-rules it is too old to parse - see ADR-020.
   */
  jsLevel: JsLevel;
  /**
   * Write a .map beside each minified CSS and JS file, holding the original
   * text. Browser dev tools then show the code as written, and the original can
   * always be recovered from the map alone.
   */
  sourceMaps: boolean;
};

export type JsLevel = 'safe' | 'balanced' | 'max';

export const JS_LEVELS: Record<JsLevel, { label: string; note: string }> = {
  safe: {
    label: 'Safe',
    note: 'Removes spaces, comments and redundant syntax. Never changes a single name, so code that looks up its own names keeps working.',
  },
  balanced: {
    label: 'Balanced',
    note: 'Also shortens names that exist only inside a function or a module. Names other scripts or your HTML can reach are never changed. Files that read their own names (eval, AngularJS injection) are automatically kept at Safe.',
  },
  max: {
    label: 'Maximum',
    note: 'Balanced, then a second, slower pass with Terser. Usually a few percent smaller. Same rule: global names are never changed.',
  },
};

/**
 * Explicit version floors rather than a browserslist query.
 *
 * `browserslist` resolves queries by reading config files and the caniuse
 * database off disk, which is not something that happens in a browser tab.
 * Naming the floors directly is honest about what is being targeted and costs
 * no dependency. See ADR-013.
 */
export type TargetPreset = 'modern' | 'wide' | 'legacy';

export const TARGETS: Record<TargetPreset, { label: string; browsers: Record<string, number> }> = {
  modern: {
    label: 'Latest',
    browsers: { chrome: 111, firefox: 113, safari: 16.4, edge: 111 },
  },
  wide: {
    label: 'Since 2021',
    browsers: { chrome: 90, firefox: 88, safari: 14, edge: 90 },
  },
  legacy: {
    label: 'Since 2017',
    browsers: { chrome: 61, firefox: 60, safari: 11, edge: 79 },
  },
};

export const TEXT_DEFAULTS: TextSettings = {
  css: true,
  js: true,
  html: true,
  svg: true,
  json: true,
  xml: true,
  gzip: true,
  brotli: false,
  target: 'wide',
  jsLevel: 'balanced',
  sourceMaps: true,
};
