export type SocialLink = {
  id: 'instagram' | 'facebook' | 'tiktok' | 'youtube' | 'linkedin';
  label: string;
  href: string;
};

/** Liens publics Quizz+ — à ajuster si les handles changent. */
export const LANDING_SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/quizzplus/',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    href: 'https://www.facebook.com/quizzplus',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    href: 'https://www.tiktok.com/@quizzplus',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    href: 'https://www.youtube.com/@quizzplus',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/company/digigroup',
  },
];
