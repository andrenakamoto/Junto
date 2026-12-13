// Prérendu du site d'accueil pour Google (2026-12-13) : construit à part (vite build --ssr) par scripts/prerender.mjs,
// jamais chargé par le navigateur. Rend l'accueil et les trois pages par public dans les 4 langues (adresses : lib/landingPaths.ts).
(globalThis as { __EVLY_PRERENDER__?: boolean }).__EVLY_PRERENDER__ = true;

import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import i18n, { t } from './i18n';
import { LandingPage } from './pages/LandingPage';
import { LANDING_PAGES, landingPath, type SiteLang } from './lib/landingPaths';

const tk = (key: string) => t(key as 'landing.hero.title');

// Une page par langue et par public : accueil.html, amis.html… (français), accueil-de.html, freunde-de.html… (préfixe /de, /it, /en)
export const PAGES = LANDING_PAGES.map(p => {
  const base = p.path === '/' || /^\/(de|it|en)$/.test(p.path) ? 'accueil' : p.path.split('/').pop()!;
  return {
    ...p,
    file: p.lang === 'fr' ? base : `${base}-${p.lang}`,
    // Les autres langues de la même page (balises hreflang)
    alternates: (['fr', 'de', 'it', 'en'] as SiteLang[]).map(l => ({ lang: l, path: landingPath(l, p.aud) })),
  };
});

export async function render(path: string) {
  const page = PAGES.find(p => p.path === path)!;
  await i18n.changeLanguage(page.lang);
  const aud = page.aud ?? undefined;
  const html = renderToString(
    <StaticRouter location={path}>
      <LandingPage audience={aud} />
    </StaticRouter>,
  );
  const base = aud ? `landing.aud.${aud}.faq` : 'landing.aud.neutral.faq';
  const faq = ['1', '2', '3', '4', '5'].map(n => ({ q: tk(`${base}.q${n}`), a: tk(`${base}.a${n}`) }));
  return {
    html,
    title: aud ? tk(`landing.aud.${aud}.pageTitle`) : t('landing.pageTitle'),
    description: aud ? tk(`landing.aud.${aud}.meta`) : t('landing.metaDescription'),
    faq,
  };
}
