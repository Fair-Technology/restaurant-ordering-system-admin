import { contrastRatio } from './contrast';

const HEX = /^#[0-9A-Fa-f]{6}$/;

const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/**
 * Generated neutral colour block used as the last-resort cover: shop accent colour
 * with the shop name as text. Mirrors what guests see on the storefront.
 */
export function buildDefaultCoverDataUrl(shopName: string, accentColor: string): string {
  const fill = HEX.test(accentColor) ? accentColor : '#C2410C';
  const name = (shopName ?? '').trim();
  const textColor = contrastRatio(fill, '#FFFFFF') >= contrastRatio(fill, '#111111') ? '#FFFFFF' : '#111111';
  const fontSize = name.length <= 16 ? 72 : name.length <= 28 ? 56 : name.length <= 44 ? 40 : 30;
  const text = name
    ? `<text x="600" y="200" text-anchor="middle" dominant-baseline="central" font-family="system-ui, sans-serif" font-weight="600" font-size="${fontSize}" fill="${textColor}">${escapeXml(name)}</text>`
    : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400"><rect width="1200" height="400" fill="${fill}"/>${text}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
