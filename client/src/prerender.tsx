// Prérendu du site d'accueil pour Google (2026-12-13) : construit à part (vite build --ssr) par scripts/prerender.mjs,
// jamais chargé par le navigateur. Rend la page d'accueil et les trois pages par public en français, la langue d'origine.
(globalThis as { __EVLY_PRERENDER__?: boolean }).__EVLY_PRERENDER__ = true;

import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import i18n, { t } from './i18n';
import { LandingPage, AUDIENCE_PATHS, type Audience } from './pages/LandingPage';

const tk = (key: string) => t(key as 'landing.hero.title');

export const PAGES: { path: string; file: string; audience?: Audience }[] = [
  { path: '/', file: 'accueil' },
  ...(['friends', 'clubs', 'pros'] as Audience[]).map(a => ({ path: AUDIENCE_PATHS[a], file: AUDIENCE_PATHS[a].slice(1), audience: a })),
];

export async function render(path: string) {
  await i18n.changeLanguage('fr');
  const page = PAGES.find(p => p.path === path)!;
  const aud = page.audience;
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
