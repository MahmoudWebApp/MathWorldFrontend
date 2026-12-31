import type { BrandProfile, PlatformSocialLink } from '@/store/api/platformBrandApi';

// Do not fill missing public contact fields with the signed-in admin's identity.
export function editableBrandProfile(profile: BrandProfile): BrandProfile {
  return structuredClone(profile);
}

export function withOfficialSocialLinks(profile: BrandProfile, links: PlatformSocialLink[]): BrandProfile {
  return { ...profile, SocialLinks: structuredClone(links) };
}
