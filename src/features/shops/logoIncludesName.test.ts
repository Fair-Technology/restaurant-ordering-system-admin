import { describe, expect, it } from 'vitest';
import { brandingWithLogoIncludesName, logoIncludesNameOf } from './logoIncludesName';

describe('logoIncludesNameOf', () => {
  it('is off when never set or when there is no branding', () => {
    expect(logoIncludesNameOf(undefined)).toBe(false);
    expect(logoIncludesNameOf(null)).toBe(false);
    expect(logoIncludesNameOf({ logoUrl: null })).toBe(false);
  });

  it('round-trips an explicit value', () => {
    expect(logoIncludesNameOf({ logoIncludesName: true })).toBe(true);
    expect(logoIncludesNameOf({ logoIncludesName: false })).toBe(false);
  });
});

describe('brandingWithLogoIncludesName', () => {
  it('sets the tick and leaves every other field untouched', () => {
    const stored = { logoUrl: 'https://x/logo.png', heroImageUrl: 'https://x/hero.jpg', accentColor: '#C2410C', showHero: false };
    expect(brandingWithLogoIncludesName(stored, true)).toEqual({ ...stored, logoIncludesName: true });
    expect(brandingWithLogoIncludesName({ ...stored, logoIncludesName: true }, false)).toEqual({ ...stored, logoIncludesName: false });
  });

  it('does not invent showHero when the shop never set it', () => {
    expect(brandingWithLogoIncludesName({ logoUrl: 'https://x/l.png' }, true).showHero).toBeUndefined();
  });

  it('works for a shop with no branding yet', () => {
    const expected = { logoUrl: null, heroImageUrl: null, accentColor: null, showHero: undefined, logoIncludesName: true };
    expect(brandingWithLogoIncludesName(undefined, true)).toEqual(expected);
    expect(brandingWithLogoIncludesName(null, true)).toEqual(expected);
  });
});
