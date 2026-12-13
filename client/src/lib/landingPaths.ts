// Adresses du site d'accueil par langue (2026-12-13, versions allemande, italienne et anglaise pour Google).
// Français : /, /amis, /associations, /professionnels. Les autres langues ont un préfixe et des adresses traduites :
//   /de, /de/freunde, /de/vereine, /de/profis — /it, /it/amici, /it/associazioni, /it/professionisti — /en, /en/friends, /en/clubs, /en/professionals
// Une adresse avec préfixe impose sa langue (i18n/index.ts) ; les adresses françaises gardent la langue de la personne (choix enregistré,
// sinon navigateur), sauf pour les robots des moteurs de recherche, qui les lisent en français. Prérendu : scripts/prerender.mjs.
// Ce fichier n'importe rien d'i18n : il sert à i18n/index.ts lui-même.

export type Audience = 'friends' | 'clubs' | 'pros';
export const AUDIENCES: Audience[] = ['friends', 'clubs', 'pros'];
export type SiteLang = 'fr' | 'de' | 'it' | 'en';
export const SITE_LANGS: SiteLang[] = ['fr', 'de', 'it', 'en'];

const SLUGS: Record<SiteLang, Record<Audience, string>> = {
  fr: { friends: 'amis', clubs: 'associations', pros: 'professionnels' },
  de: { friends: 'freunde', clubs: 'vereine', pros: 'profis' },
  it: { friends: 'amici', clubs: 'associazioni', pros: 'professionisti' },
  en: { friends: 'friends', clubs: 'clubs', pros: 'professionals' },
};

/** Adresse de l'accueil (sans public) ou d'une page par public, dans une langue */
export function landingPath(lang: SiteLang, aud?: Audience | null): string {
  const prefix = lang === 'fr' ? '' : `/${lang}`;
  if (!aud) return prefix || '/';
  return `${prefix}/${SLUGS[lang][aud]}`;
}

/** Toutes les pages d'accueil : langue, public, adresse */
export const LANDING_PAGES: { lang: SiteLang; aud: Audience | null; path: string }[] =
  SITE_LANGS.flatMap(lang => [null, ...AUDIENCES].map(aud => ({ lang, aud, path: landingPath(lang, aud) })));

/** La page d'accueil que désigne une adresse (null : ce n'est pas une page d'accueil) */
export function parseLandingPath(pathname: string): { lang: SiteLang; aud: Audience | null } | null {
  const p = pathname.replace(/\/+$/, '') || '/';
  const hit = LANDING_PAGES.find(x => x.path === p);
  return hit ? { lang: hit.lang, aud: hit.aud } : null;
}

/** Langue imposée par l'adresse (préfixe /de, /it, /en d'une page d'accueil), sinon null */
export function pathLang(pathname: string): SiteLang | null {
  const hit = parseLandingPath(pathname);
  return hit && hit.lang !== 'fr' ? hit.lang : null;
}

/** Robots des moteurs de recherche : ils lisent les adresses françaises en français (pas d'après la langue de leur navigateur) */
export function isCrawler(): boolean {
  return typeof navigator !== 'undefined' && /bot|crawler|spider|slurp|Google-InspectionTool|Lighthouse/i.test(navigator.userAgent || '');
}
