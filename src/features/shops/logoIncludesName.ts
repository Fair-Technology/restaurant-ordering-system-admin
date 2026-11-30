import type { ShopBranding } from '../../services/api';

/** Whether the logo already contains the restaurant name. Absent means no (the banner switch defaults the other way). */
export function logoIncludesNameOf(branding: Partial<ShopBranding> | null | undefined): boolean {
  return branding?.logoIncludesName === true;
}

/**
 * The branding to send when saving: every other field carried over untouched
 * (a save replaces the whole branding), with the tick set as given.
 */
export function brandingWithLogoIncludesName(
  branding: Partial<ShopBranding> | null | undefined,
  logoIncludesName: boolean,
): ShopBranding {
  return {
    logoUrl: branding?.logoUrl ?? null,
    heroImageUrl: branding?.heroImageUrl ?? null,
    accentColor: branding?.accentColor ?? null,
    showHero: branding?.showHero,
    logoIncludesName,
  };
}
