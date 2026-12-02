import { describe, expect, it } from 'vitest';
import { buildDefaultCoverDataUrl } from './defaultCoverImage';

const decode = (url: string) => decodeURIComponent(url.slice('data:image/svg+xml;utf8,'.length));

describe('buildDefaultCoverDataUrl', () => {
  it('returns an svg data URL with a 1200x400 accent rect', () => {
    const url = buildDefaultCoverDataUrl('Pizza', '#C2410C');
    expect(url.startsWith('data:image/svg+xml;utf8,')).toBe(true);
    const svg = decode(url);
    expect(svg).toContain('viewBox="0 0 1200 400"');
    expect(svg).toContain('fill="#C2410C"');
  });

  it('includes the shop name, XML-escaped', () => {
    const svg = decode(buildDefaultCoverDataUrl('Tom & <Jerry>', '#C2410C'));
    expect(svg).toContain('Tom &amp; &lt;Jerry&gt;');
    expect(svg).not.toContain('<Jerry>');
  });

  it('omits the text element for empty or whitespace names', () => {
    expect(decode(buildDefaultCoverDataUrl('', '#C2410C'))).not.toContain('<text');
    expect(decode(buildDefaultCoverDataUrl('   ', '#C2410C'))).not.toContain('<text');
  });

  it('uses dark text on a light accent and white text on a dark accent', () => {
    expect(decode(buildDefaultCoverDataUrl('X', '#FFF3B0'))).toContain('fill="#111111">X');
    expect(decode(buildDefaultCoverDataUrl('X', '#1E293B'))).toContain('fill="#FFFFFF">X');
  });
});
