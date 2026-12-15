// Plain site facts shared by the browser code and the server functions in api/.
// No React or icon imports here: api/ imports this file.

export const SITE_URL = 'https://marsprojectwebsitev10.vercel.app';
export const CONTACT_EMAIL = 'marsprojectatl@gmail.com';

export const SOCIAL = {
  instagram: { handle: '@marsprojectatl', href: 'https://instagram.com/marsprojectatl' },
  tiktok: { handle: '@marsprojectatl', href: 'https://tiktok.com/@marsprojectatl' },
  linktree: { href: 'https://linktr.ee/marsprojectatl' },
} as const;
