"use client";

import { ExternalLink } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import type { PlatformSocialLink } from '@/store/api/platformBrandApi';
import { socialLinks } from './socialLinks';

/** Shared square social control for footer and contact information. */
export function SocialBrandLink({social, ar}: {social: PlatformSocialLink; ar: boolean}) {
  const reduced = useReducedMotion();
  const label = ar ? social.LabelAr : social.LabelEn;
  return <motion.a data-social-brand-link href={social.Url} target="_blank" rel="noopener noreferrer"
    whileTap={reduced ? undefined : {scale:.94}} className="mw-social-brand grid h-11 w-11 shrink-0 place-items-center rounded-none border focus-visible:outline-2"
    aria-label={label} title={label}>
    {socialLinks.find(item=>item.name.toLowerCase()===social.Platform.toLowerCase())?.icon ?? <ExternalLink className="h-4 w-4"/>}
  </motion.a>;
}
