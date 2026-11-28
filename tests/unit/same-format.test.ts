import { describe, expect, it } from 'vitest';
import { samePath } from '../../src/lib/naming';
import { needsFor } from '../../src/lib/needs';
import { DEFAULTS, FONT_DEFAULTS, TEXT_DEFAULTS, sameFormatOf } from '../../src/lib/settings';
import type { Asset } from '../../src/lib/types';

describe('same format, same size (ADR-050)', () => {
  it('is the default output', () => {
    expect(DEFAULTS.output).toBe('same');
    // ADR-051: scaled down to 1920 px wide unless asked otherwise; never enlarged.
    expect(DEFAULTS.maxWidth).toBe(1920);
  });

  it('keeps the name when the format stays', () => {
    expect(samePath('img/photo.jpg', 'image/jpeg')).toBe('img/photo.jpg');
    expect(samePath('photo.JPEG', 'image/jpeg')).toBe('photo.JPEG');
    expect(samePath('logo.png', 'image/png')).toBe('logo.png');
    expect(samePath('a/b.webp', 'image/webp')).toBe('a/b.webp');
  });

  it('changes only the extension when browsers cannot show the source format', () => {
    expect(samePath('IMG_0001.HEIC', 'image/jpeg')).toBe('IMG_0001.jpg');
    expect(samePath('scans/page.tiff', 'image/jpeg')).toBe('scans/page.jpg');
    expect(samePath('shot.bmp', 'image/png')).toBe('shot.png');
  });

  it('encodes WebP and AVIF as themselves, everything else with the safe fallback', () => {
    expect(sameFormatOf('image/webp')).toBe('webp');
    expect(sameFormatOf('image/avif')).toBe('avif');
    expect(sameFormatOf('image/jpeg')).toBe('fallback');
    expect(sameFormatOf('image/png')).toBe('fallback');
  });

  it('loads only the one codec a file needs', () => {
    const asset = { path: 'a.webp', mime: 'image/webp', kind: 'image' } as Asset;
    const settings = { image: DEFAULTS, font: FONT_DEFAULTS, text: TEXT_DEFAULTS };
    expect(needsFor(asset, settings)).toEqual(['resize', 'webp']);
    expect(needsFor({ ...asset, mime: 'image/png' }, settings)).toEqual(['resize', 'png']);
  });
});
