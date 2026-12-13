// Prérendu du site d'accueil pour Google (2026-12-13) — à lancer après « npm run build » (npm run prerender, appelé par deploy.sh).
// Écrit dans dist/ :
//   prerendu/<page>.html pour les 16 pages d'accueil (4 langues × accueil + 3 publics, adresses dans src/lib/landingPaths.ts) :
//     accueil.html, amis.html, associations.html, professionnels.html (français), accueil-de.html, vereine-de.html…
//     = index.html avec le texte complet de la page dans sa langue, son titre, sa description, l'adresse canonique, les autres
//       langues (hreflang) et les données structurées ; nginx les sert pour ces adresses (deploy/infomaniak/nginx-evly.conf).
//   prerendu/garde.js = petit script lu avant l'affichage : il cache le texte prérendu (et montre l'écran d'attente habituel)
//     quand l'app ne va pas afficher cette page-là (adresse française vue dans une autre langue, personne connectée ou public
//     déjà choisi sur un accueil).
//   sitemap.xml (avec les versions linguistiques de chaque page)
// React remplace ensuite le contenu prérendu par la vraie page (createRoot, pas d'hydratation : rien à garder en accord).
import { build } from 'vite';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SSR = path.join(ROOT, 'dist-prerendu');
const SITE = 'https://www.evly.ch';

await build({
  root: ROOT,
  logLevel: 'warn',
  build: { ssr: 'src/prerender.tsx', outDir: SSR, emptyOutDir: true, rollupOptions: { output: { format: 'esm', entryFileNames: 'prerender.mjs' } } },
  ssr: { noExternal: true },
});
const { render, PAGES } = await import(pathToFileURL(path.join(SSR, 'prerender.mjs')).href);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonLd = obj => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

// Adresses absolues : les pages /de/vereine… sont à deux niveaux, où « ./assets » pointerait vers /de/assets (base: './' de Vite)
const template = (await readFile(path.join(DIST, 'index.html'), 'utf8')).replace(/(href|src)="\.\//g, '$1="/');
if (!template.includes('<div id="root">')) throw new Error('index.html : <div id="root"> introuvable');
await mkdir(path.join(DIST, 'prerendu'), { recursive: true });

const organization = {
  '@context': 'https://schema.org', '@type': 'Organization', name: 'EvLY', url: `${SITE}/`, logo: `${SITE}/og-evly.png`,
  email: 'info@evly.ch', slogan: 'Events Linked to You', areaServed: ['CH', 'FR'],
  sameAs: ['https://apps.apple.com/app/id6818454100', 'https://play.google.com/store/apps/details?id=ch.evly.app'],
};
const application = {
  '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'EvLY', url: `${SITE}/`,
  applicationCategory: 'SocialNetworkingApplication', operatingSystem: 'Web, iOS, Android', inLanguage: ['fr', 'de', 'it', 'en'],
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'CHF' },
};

const OG_LOCALE = { fr: 'fr_CH', de: 'de_CH', it: 'it_CH', en: 'en_GB' };
const hreflangs = page => [
  ...page.alternates.map(a => `<link rel="alternate" hreflang="${a.lang}" href="${SITE}${a.path}" />`),
  // Par défaut : l'adresse française, qui s'affiche dans la langue de la personne
  `<link rel="alternate" hreflang="x-default" href="${SITE}${page.alternates[0].path}" />`,
];

for (const page of PAGES) {
  const { html, title, description, faq } = await render(page.path);
  const url = `${SITE}${page.path}`;
  const head = [
    `<link rel="canonical" href="${url}" />`,
    ...hreflangs(page),
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${OG_LOCALE[page.lang]}" />`,
    // Écran d'attente seulement si garde.js le demande (sinon, le texte prérendu s'affiche tout de suite)
    '<style>.evly-attente-ecran{display:none}html.evly-attente .evly-attente-ecran{display:block}html.evly-attente .evly-prerendu{display:none}</style>',
    '<script src="/prerendu/garde.js"></script>',
    jsonLd(page.aud ? { ...application, inLanguage: page.lang } : [organization, application]),
    jsonLd({
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    }),
  ].join('\n    ');

  let out = template
    .replace(/<html lang="[a-z]+">/, `<html lang="${page.lang}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(description)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(description)}$2`)
    .replace('</head>', `    ${head}\n  </head>`);
  // L'écran d'attente d'origine reste dans #root, caché par défaut ; le texte de la page vient à côté
  out = out.replace(/<div id="root">([\s\S]*)<\/div>(\s*<\/body>)/, (_m, wait, end) =>
    `<div id="root"><div class="evly-attente-ecran">${wait}</div><div class="evly-prerendu">${html}</div></div>${end}`);
  if (!out.includes('evly-prerendu')) throw new Error(`${page.path} : contenu non inséré`);
  await writeFile(path.join(DIST, 'prerendu', `${page.file}.html`), out);
  console.log(`prérendu ${page.path} → prerendu/${page.file}.html (${Math.round(out.length / 1024)} Ko)`);
}

// Même règle que i18n/index.ts (adresse /de… : sa langue ; robot : le français ; sinon langue choisie, puis navigateur, puis le
// français) et que App.tsx (Home : personne connectée → ses événements, public déjà choisi → sa page)
await writeFile(path.join(DIST, 'prerendu', 'garde.js'), `(function () {
  try {
    var LANGS = ['fr', 'de', 'it', 'en'];
    var pick = function (v) { v = String(v || '').slice(0, 2).toLowerCase(); return LANGS.indexOf(v) >= 0 ? v : null; };
    var lang = pick(localStorage.getItem('evly_lang'));
    if (!lang) {
      var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
      for (var i = 0; i < list.length && !lang; i++) lang = pick(list[i]);
    }
    // [/] plutôt que \\/ : ce texte est dans une chaîne modèle, où « \\/ » perdrait sa barre oblique inverse
    var path = location.pathname.replace(/[/]+$/, '') || '/';
    var prefixed = /^[/](de|it|en)([/]|$)/.test(path);
    var crawler = /bot|crawler|spider|slurp|Google-InspectionTool|Lighthouse/i.test(navigator.userAgent || '');
    var home = /^[/](de|it|en)$/.test(path) || path === '/';
    var hide = (!prefixed && !crawler && lang && lang !== 'fr') ||
      (home && (localStorage.getItem('estelle_token') || localStorage.getItem('evly_home_audience')));
    if (hide) document.documentElement.className += ' evly-attente';
  } catch (e) { /* stockage indisponible : le texte prérendu reste affiché */ }
})();
`);

// Plan du site : pages publiques à faire connaître (les autres adresses demandent un compte ou un lien)
const today = new Date().toISOString().slice(0, 10);
const urls = [
  ...PAGES.map(p => ({ loc: p.path, priority: p.aud ? '0.9' : '1.0', alternates: hreflangs(p) })),
  { loc: '/sorties', priority: '0.7' }, { loc: '/pere-noel', priority: '0.6' }, { loc: '/decouvrir.html', priority: '0.5' },
  { loc: '/confidentialite', priority: '0.2' }, { loc: '/mentions-legales', priority: '0.2' },
];
await writeFile(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map(u => `  <url><loc>${SITE}${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority>${
  (u.alternates ?? []).map(a => `\n    ${a.replace('<link rel="alternate"', '<xhtml:link rel="alternate"').replace(' />', '/>')}`).join('')}${u.alternates ? '\n  ' : ''}</url>`).join('\n')}
</urlset>
`);
await rm(SSR, { recursive: true, force: true });
console.log('sitemap.xml écrit');
