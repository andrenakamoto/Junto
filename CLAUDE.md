# EvLY / Junto

Application web sociale nommée **Junto** en interne (repo, packages, sous-domaine
API) mais rebrandée **EvLY** côté utilisateur final (titre de page, logo,
textes UI). Slogan : "Events Linked to You". Les deux noms (Junto/EvLY)
coexistent dans le code — ne pas essayer de "corriger" l'un ou l'autre sans
demander.

L'app s'appelait "Estelle" jusqu'au 2026-08-23, date du rebranding vers
"EvLY" (nom de domaine **evly.ch** acheté sur Infomaniak). La migration de
domaine est terminée le 2026-08-23 : DNS, Vercel, CORS et emails (Resend)
pointent tous vers evly.ch, voir section Déploiement pour le détail.
**estelle.fan a été volontairement coupé le 2026-08-23** (CORS backend,
OAuth Google, domaine retiré de Vercel — voir section Déploiement) ; ne
pas le rebrancher sans demander. L'`appId` Capacitor (`com.estelle.app`)
et le dossier Cloudinary (`estelle/`) restent inchangés, non liés au nom
de domaine.

Repo GitHub : https://github.com/andrenakamoto/Junto (branche main)
Toute la communication utilisateur (UI, commits, docs) est en **FRANÇAIS**.

## Concept

EvLY sert aux groupes de proches qui veulent se retrouver facilement.
Trois niveaux d'organisation :
- **Cercle** = le groupe (ex. "Les amis du lundi"), rejoint avec son **code d'accès seul**
  (depuis le 2026-10-03 : le nom est modifiable, il ne sert plus à rejoindre ; /join limité à
  20 tentatives / 15 min), par lien, QR code ou invitation d'un compte existant
  (lien `/rejoindre?code=XXXXXX[&planId=…&plan=…]` ; `JoinPage` affiche le nom actuel via
  GET /circles/by-code/:code — les anciens liens avec `name=` restent valables)
- **Plan** = le salon lié à un événement précis (ex. "Resto vendredi soir ?"),
  avec titre, description, date/heure, lieu
- **Chat** = messagerie temps réel à l'intérieur d'un Plan

Rejoindre un Plan = donner son accord explicite (RSVP : "Je suis in" /
"Peut-être" / "Je passe"), pas d'entrée silencieuse. Les Plans expirent
automatiquement après leur endDate (suppression auto toutes les heures côté
serveur, **en production uniquement** — voir section base de données).

Le fichier `concept.md` à la racine du repo contient le document produit
d'origine (vision v1 + roadmap v2) — le consulter si une feature demandée
touche à la vision produit. La majorité des idées "v2" du concept ont été
implémentées le 2026-08-23 (voir plus bas).

## ⚠️ Base de données — à lire avant toute manipulation Prisma

**Il n'existe pas de base de données de dev séparée.** Le `DATABASE_URL` dans
`server/.env` local pointe directement vers le Postgres Railway du projet
("radiant-spontaneity", service "Postgres", host gondola.proxy.rlwy.net) —
c'est-à-dire probablement la même base que la production. Toute commande
Prisma ou tout démarrage du serveur en local touche potentiellement de
vraies données.

Conséquences pratiques :

1. **Ne jamais lancer `prisma migrate dev` (sans `--create-only`) ni
   `prisma db push` en aveugle contre cette base.** Toujours :
   `npx prisma migrate dev --name <nom> --create-only` (génère la migration
   SANS l'appliquer) → **relire le SQL généré** (doit être additif : ADD
   COLUMN / CREATE TABLE, jamais DROP sans avoir vérifié avec l'utilisateur)
   → `npx prisma migrate deploy` pour appliquer proprement.
2. **Les jobs cron** (suppression des Plans expirés, rappels 24h avant un
   Plan, résumé hebdomadaire) **sont volontairement désactivés en local.**
   Ils ne tournent que si `RAILWAY_ENVIRONMENT_NAME` est présent (vrai
   déploiement Railway, jamais le cas en local) ou si `ENABLE_CRON=true`
   est positionné explicitement. Voir `server/src/index.ts`. Ne pas retirer
   cette protection — elle a été ajoutée après qu'un simple `npm run dev`
   local a failli marquer à tort un vrai rappel comme envoyé.
3. *(Depuis le 2026-10-11 : emails par le **SMTP d'Infomaniak**, `lib/mailer.ts` ; sans `SMTP_HOST` en local, aucun email
   n'est envoyé et l'appel renvoie une erreur. Resend et son paquet sont supprimés ; le paragraphe suivant est historique.)*
   **`RESEND_API_KEY` n'est pas dans le `.env` local** (volontairement — il
   l'est sur Railway). `server/src/lib/mailer.ts` retombe sur une clé
   factice `'dev-placeholder'` pour que le serveur démarre quand même en
   local ; les emails échouent silencieusement en local (401), c'est normal
   et voulu. Le SDK Resend ne lève **pas** d'exception sur une clé invalide,
   il renvoie `{ data: null, error }` — toujours vérifier `result.error`,
   jamais supposer qu'un `await resend.emails.send()` qui ne throw pas a
   réussi.
   Nuance importante : seuls les **jobs cron** (rappels 24h, résumé
   hebdomadaire, suppression des Plans expirés) sont gated derrière
   `RAILWAY_ENVIRONMENT_NAME`/`ENABLE_CRON`. Les emails **déclenchés
   directement par une action utilisateur** (inscription, reset password,
   nouveau Plan créé, invitation par email) s'exécutent toujours,
   local ou prod — comme pour tout le reste, ils échoueront juste
   silencieusement en local faute de vraie clé Resend.
4. Avant de démarrer le serveur en local pour tester (`npm run dev` dans
   `server/`), garder à l'esprit que ça se connecte à la base réelle. C'est
   acceptable pour lire/tester des routes GET, mais réfléchir à deux fois
   avant toute opération qui écrit (créer un compte de test, un Cercle de
   test, etc.) — ça sera visible par de vrais utilisateurs.
5. L'historique de migrations (`server/prisma/migrations/`) a été
   reconstruit le 2026-08-23 (il était cassé depuis le tout premier commit,
   verrouillé sur sqlite alors que le schema est postgresql depuis toujours
   — Railway s'appuyait uniquement sur `prisma db push --accept-data-loss`
   au déploiement, donc ce problème ne s'était jamais exprimé). Il part
   d'une migration baseline (`20260823092506_baseline`) qui reflète le
   schema tel qu'il était avant cette date, marquée "déjà appliquée" sans
   avoir été exécutée. Ne pas supprimer ce dossier.
6. Le déploiement Railway (`server/railway.toml`) exécute
   `npx prisma db push --accept-data-loss && node dist/index.js` au
   démarrage — donc en prod, le schema se synchronise automatiquement
   depuis `schema.prisma` à chaque déploiement, indépendamment du dossier
   migrations. Garder `schema.prisma` et les migrations locales cohérents
   entre eux malgré tout, pour que les deux mécanismes (dev via migrate,
   prod via db push) ne divergent jamais.

## Stack technique

- **Frontend** : React 18 + TypeScript + Vite + Tailwind CSS, react-router-dom,
  axios, socket.io-client, lucide-react (icônes)
- **Charte couleur "Corail"** (2026-08-23) : la couleur de marque n'est
  **pas** une classe Tailwind dédiée — `client/tailwind.config.js` redéfinit
  directement l'échelle `indigo` (50→950) avec des tons corail. Toutes les
  classes `bg-indigo-*`/`text-indigo-*`/`border-indigo-*`/`from-indigo-*`
  du codebase en héritent automatiquement ; ne pas s'étonner de voir
  "indigo" dans le nom des classes alors que le rendu est corail — c'est
  volontaire, documenté ici pour éviter la confusion. Les couleurs
  codées en dur en hexadécimal (hors classes Tailwind) ont aussi été
  mises à jour à la main : `client/public/logo-evly.svg` (dégradé du
  logo), la couleur du QR code dans `InviteModal.tsx`, et les boutons
  dans les emails HTML côté serveur (`background:#ea5a2b`). Les couleurs
  sémantiques (emerald/amber/red pour succès/attention/danger) et la
  palette `CIRCLE_COLORS` (8 couleurs au choix pour un Cercle, dupliquée
  côté client et serveur) sont restées inchangées.
- **Thème clair** (2026-09-27) : les colonnes de navigation (Cercles,
  Plans, Tous mes plans, Calendrier) sont passées du sombre (slate-900/800)
  au clair — fond `slate-100`/`slate-50`, cartes blanches `shadow-sm` +
  bordure `slate-200`, liseré de couleur du Cercle à gauche, élément
  sélectionné en corail plein (`bg-indigo-600`, texte blanc). Logo en
  `LogoFull light`. Les pages d'authentification restent sombres.
  Depuis le 2026-09-29 : déconnexion en haut à droite de la barre latérale
  (à côté du logo, plus à côté du menu ☰), boutons « Créer un Cercle » /
  « Rejoindre un Cercle » sous « Mes Cercles » (retirés du menu), et
  « Créer un Plan » en bouton corail plein en bas de la liste des Plans.
  Depuis le 2026-10-19 (`CircleSidebar`) : sur téléphone, « Tous mes plans » et « Calendrier » côte à côte ;
  petits boutons « Créer » / « Rejoindre » sur la ligne « Mes Cercles » (en dessous sur grand écran, colonne de
  256 px) ; **tri « Activité / Date »** des Cercles (`PlanSortToggle`, `useCircleSort`, `localStorage`
  `evly_circle_sort`, séparé du tri des Plans ; Date = prochain événement, `sortCircles` de `lib/order.ts`, sans Plan
  à venir à la fin) ; **recherche par nom** dès 5 Cercles (sans accents ni majuscules).
- **Écrans peu hauts** : variante Tailwind `short:` (`max-height: 500px` **et `min-aspect-ratio: 3/2`** depuis le 2026-12-06,
  téléphone en paysage, définie dans `tailwind.config.js` ; sans le rapport largeur / hauteur, un téléphone debout dont le clavier
  est ouvert passait en `short:` : bande blanche sous le chat, mauvais défilement). Toucher le champ d'un chat (`onFocus` de
  `ChatInput`) ramène au dernier message. Colonnes et
  fiches (Plan, sondage) y défilent d'un bloc (`short:overflow-y-auto` sur
  la racine, `short:flex-none short:overflow-visible` sur les zones
  défilantes internes), onglets `short:sticky top-0`, saisie du chat et
  pieds de colonne `short:sticky bottom-0`. À appliquer à toute nouvelle
  colonne/fiche avec en-tête fixe.
  **Téléphone en paysage** (2026-11-15) : les variantes `md:` et `lg:` exigent aussi `min-height: 501px` (`screens` de
  `tailwind.config.js`), et le code utilise `PHONE_QUERY` / `WIDE_QUERY` / `isWideScreen` de `lib/layout.ts` (jamais
  `(max-width: 767px)` en dur) : un téléphone couché garde une colonne à la fois et le Plan en entier, comme en portrait.
- **Logo / wordmark** (2026-08-24) : plus d'icône dans l'app — la marque
  est un wordmark typographique pur, "**Ev**LY" avec "Ev" en italique fine
  (police **Fraunces**, `ital,wght@1,300`, blanc sur fond sombre / `#1e293b`
  sur fond clair via la prop `light`) et "LY" en gras (`wght@800`) dans le
  corail de marque `#ea5a2b`. Composant unique `client/src/components/ui/Logo.tsx`
  (`Wordmark`, exporté sous les noms historiques `LogoIcon`/`LogoFull` pour
  ne pas casser les ~9 points d'usage — `size`/`iconSize` contrôlent la
  taille en px, `light` inverse la couleur de "Ev" pour les fonds clairs,
  ex. l'empty state de DashboardPage). Police chargée dans `client/index.html`
  (a remplacé Playfair Display, qui n'est plus utilisée nulle part).
- **Brochure associations** (refaite le 2026-10-05, **associations uniquement** — la partie
  entreprises a été retirée à la demande de l'utilisateur) :
  `client/public/fichiers/evly-associations-entreprises.pdf` (**9 pages** A4 ; le 2026-10-27, page 5 « Préparer un événement, en équipe » : Tâches, Déroulé, Idées, captures faites sans base par `capture-equipe.js` + `harness-equipe.tsx` ; le 2026-10-17, page 6 « Communiquer, annoncer, inscrire » : discussion du Cercle, notifications, Plan pour plusieurs Cercles, mode annonce et affiche, transports publics, Plan terminé 24 h ; depuis le 2026-10-10 : une page
  entière pour l'**Assemblée** — captures de l'onglet et du PV —, « Décider ensemble », liste d'attente,
  jeux cités sans détail ; vouvoiement ; nom de fichier conservé pour les liens existants), liée sous « Découvrir EvLY en 1 minute » dans AuthPage via
  **`/brochure`**. Téléchargements comptés (2026-09-29) : `client/vercel.json`
  redirige `/brochure` et l'ancienne adresse `/evly-associations-entreprises.pdf`
  vers `GET /api/stats/go/brochure` (Railway), qui compte +1 dans PageVisit
  (`page = 'brochure'`, mêmes règles que ci-dessous, sans exclusion des
  personnes connectées) puis redirige vers le fichier dans `/fichiers/`
  (`TRACKED_FILES` dans `lib/pageVisits.ts`). Ne pas remettre le PDF à la
  racine de `public/` : la redirection de l'ancienne adresse bouclerait. Sources (HTML → PDF avec
  Playwright, captures réelles de l'app sur une base jetable, club fictif « Les Rayons », club
  cycliste de Carouge) dans **`~/Desktop/01-EvLY/03_Marketing/02_Associations/Brochure associations (sources)/`** sur le Mac de
  l'utilisateur, avec un LISEZMOI pour tout régénérer (`seed-club.js`, `capture.js`, `build.js`).
  Annonce les apps iPhone et Android (p. 1, p. 6 et FAQ ; mis à jour le 2026-10-25 à la sortie Android). `seed-ag-seance.js` (séance de l'AG, après `seed-club.js`) et `add-icons.js` (icônes
  Lucide) dans le même dossier. La régénérer quand une fonctionnalité mise en avant change.
- **Brochure professionnels** (2026-10-19) : `client/public/fichiers/evly-professionnels.pdf` (**7 pages** A4, vouvoiement,
  **aucun prix**) pour les bars, clubs, salles, organisateurs, écoles et cours, activités de groupe (escape game, karting) : Mode annonce et affiche, inscriptions et liste
  d'attente, « Y aller avec un Cercle » (schéma constellation), cours récurrents, planning du jour J, fidéliser, FAQ. Lien
  **`/brochure-pro`** (bloc nginx `location = /brochure-pro`, ajouté dans `deploy/infomaniak/nginx-evly.conf` **et à la main sur le
  serveur**) → `GET /api/stats/go/brochure-pro` (compteur `brochure-pro`, `TRACKED_FILES`), lien « Professionnels (PDF) » dans le pied
  de `AuthPage`, panneau admin. Sources (captures de la démo) : `~/Desktop/01-EvLY/03_Marketing/01_Professionnels/Brochure
  professionnels (sources)/` avec un LISEZMOI.
- **Conditions d'utilisation** : `client/src/components/ui/TermsModal.tsx`
  (version 5 du 2026-10-23 : article « Découvrir » ; version 4 du 2026-10-09, réécrite à la demande de l'utilisateur pour « bien le protéger », 26 articles
  numérotés automatiquement, une version par langue dans `components/ui/terms/*.tsx`) : en plus de la v3, réponses sans compte, **responsabilité des
  organisations** (usage du Service, données de leurs membres au sens de la nLPD), « Signaler » / masquer,
  **rôle d'hébergeur** (aucun contrôle préalable), participation aux événements **à ses propres risques**,
  **Assemblées et votes** (statuts et Code civil font foi, convocation EvLY ≠ forme statutaire, vote secret non
  certifié, PV à relire et signer, nom de famille dans le PV), **Jeux et tirages au sort**, notifications sans
  garantie de réception, **aucune garantie de sauvegarde**, services de tiers, pas d'usage critique, propriété
  intellectuelle et suggestions, limitation de responsabilité **avec la réserve de l'art. 100 CO** (faute
  intentionnelle / grave négligence — sans elle, la clause risquerait d'être annulée), force majeure,
  dispositions finales. `CURRENT_TERMS_VERSION` = 5 : tout le monde les accepte à nouveau. Non relues par un
  juriste.
- **Guide d'utilisation** : `client/src/components/ui/GuideModal.tsx` (menu ☰), refait le 2026-10-09 :
  synthèse « EvLY en bref », sommaire cliquable, puis une fiche dépliable par fonction, rangées par thème
  (`GROUPS` : Les bases, Dans un Plan, Fonctions à activer, Rester informé, Règles et organisation, Garder une
  trace, Ton compte). **Y ajouter une fiche pour toute nouvelle fonction.** La version acceptée est
  `User.acceptedTermsVersion`, comparée à `CURRENT_TERMS_VERSION`
  (`server/src/routes/auth.ts`) : l'incrémenter redemande l'acceptation à
  tout le monde à la prochaine ouverture de l'app — à faire pour toute
  modification substantielle, en même temps que la date affichée dans la
  modale.
- **Politique de confidentialité** (nLPD, publiée le 2026-09-28) :
  `client/src/pages/PrivacyPage.tsx`, route publique `/confidentialite`,
  liée depuis AuthPage (pied de page), TermsModal et le menu de la barre
  latérale. Tableau des prestataires (`processors`) avec pays et garantie
  de transfert (DPF ou clauses contractuelles). **La mettre à jour** (dans les 4 langues, `pages/privacy/*.tsx`, et
  sa date de version) à chaque nouveau prestataire, nouvelle donnée
  collectée ou changement de région d'hébergement. Depuis le 11 octobre 2026 : **hébergement Infomaniak, Suisse**
  (serveur, base, site, fichiers, emails, Swiss Backup) ; restent aux États-Unis Google / Apple (notifications push,
  connexion Google, polices) — le relais Railway a été retiré le 18 octobre 2026 ; journaux du serveur 7 jours (journald +
  logrotate nginx), sauvegardes 14 jours (serveur) / 30 jours (Swiss Backup).
- **Badges App Store et Google Play** sur la page de connexion (2026-10-17 ; Google Play depuis le 2026-10-25, **app Android publiée en
  production**, `AuthPage`, masqués dans les apps) : badges officiels dans la langue de la page (`public/badges/app-store-{fr,de,it,en}.svg`,
  outil marketing d'Apple ; `public/badges/google-play-{fr,de,it,en}.png`, play.google.com/intl/en_us/badges), liens
  `https://apps.apple.com/app/id6818454100` et `https://play.google.com/store/apps/details?id=ch.evly.app`.
- **Fiche promo publique** : `client/public/decouvrir.html` (servie telle
  quelle par Vercel sur `evly.ch/decouvrir.html`, liée depuis AuthPage
  « Découvrir EvLY en 1 minute »). Page HTML autonome, imprimable sur
  une page A4, refaite le 2026-09-28 en version **visuelle** (~100 mots :
  pictos Cercle → Plan → Chat, « avant/après » WhatsApp vs carte de Plan,
  10 tuiles de fonctions depuis le 2026-10-10 — jeux, sondages, liste d'attente, cagnotte cités sans détail, à garder synthétique —, icônes Lucide inlinées en SVG ; versions de / it / en régénérées par `client/scripts/decouvrir-i18n.mjs`, à compléter pour tout texte modifié) ; sous-titre « La messagerie ordinaire mélange tout » + phrase sur les surprises (2026-10-11), « Collègues » à la place d'« Entreprises ». Bandeau « Pas d'idée pour ce week-end ? » sous les tuiles (2026-10-27) : les événements et sorties de toute la Suisse sont dans EvLY (Découvrir) ; la fiche remplissait déjà exactement la page A4, l'impression resserre les titres de section, les icônes des tuiles et le bandeau. Pour vérifier qu'elle tient sur une page : imprimer chaque version dans un **nouvel onglet** Playwright (réutiliser l'onglet faussait le compte des pages), avec boutons
  « Créer mon compte » en haut et en bas (masqués à l'impression), qui
  pointent vers `/auth?mode=inscription` (AuthPage ouvre alors l'onglet
  inscription). L'ancienne version texte
  (comparatif en 10 lignes) est dans l'historique git. **Plus de capture de
  l'app** depuis le 2026-10-01, à la demande de l'utilisateur (« garder la
  surprise ») : la section « Dans l'app » et `decouvrir-app.jpg` ont été
  retirées ; seule la carte de Plan dessinée de « La même soirée » donne un
  aperçu. Ne pas en remettre sans demander. Imprimée, elle tient sur
  **une page A4** (`@media print` resserre la marge du haut et les titres
  de section). Pas d'ombres
  portées (`box-shadow`) dans la fiche : les lecteurs PDF les rendent en
  rectangles gris. La tenir à jour quand une fonctionnalité
  importante est ajoutée.
  **Compteur de visites** (2026-09-29) : un petit script en bas de
  `decouvrir.html` fait `navigator.sendBeacon` vers `POST
  /api/stats/visit?page=decouvrir` (`routes/stats.ts`, public, URL de l'API
  Railway codée en dur dans la page ; rien n'est envoyé hors evly.ch, sauf
  vers localhost:3999 en local ; ignoré si `estelle_token` est présent, donc
  pour les personnes connectées). Le serveur n'enregistre qu'un +1 dans
  **PageVisit** (page + jour à l'heure suisse + total) : ni cookie, ni IP,
  ni identifiant ; robots écartés par user-agent (y compris HeadlessChrome,
  donc Playwright ne compte pas sans `userAgent` forcé) ; `visitLimiter`
  (10/h par connexion, en mémoire). Affiché dans AdminPage
  (`components/admin/PageVisitsPanel.tsx`, GET /admin/page-visits?page=…,
  30 jours, un panneau pour la fiche et un pour la brochure).
  La politique de confidentialité le mentionne : le garder « anonyme » —
  toute donnée par visiteur supplémentaire imposerait de la réécrire.
  `client/public/logo-evly.svg` (l'ancienne icône badge) ne sert plus
  qu'au favicon — remplacé par un simple monogramme "EV" sur le dégradé
  corail, lisible à 16px.
- **Backend** : Node.js + Express + TypeScript, ts-node-dev en dev
- **Base de données** : PostgreSQL via Prisma ORM (migrations dans
  `server/prisma/migrations` — voir section base de données ci-dessus)
- **Temps réel** : Socket.io (chat, présence, réactions)
- **Tests** : Vitest côté serveur (`npm test` dans `server/`), limité pour
  l'instant aux fonctions pures (pas d'intégration DB, voir section tests)
- **Auth** : JWT + bcrypt, connexion par pseudo OU email (**insensible à la casse** : emails
  enregistrés en minuscules, pseudo cherché en `mode: 'insensitive'`, unicité via `isPseudoTaken`
  dans `lib/pseudo.ts` ; idem pour l'invitation à un Cercle et les @mentions), + Google Sign-In
  (google-auth-library côté serveur, qui vérifie un ID token). Côté client :
  **sur le web, Google Identity Services** (`GoogleWebButton.tsx`, script
  `accounts.google.com/gsi/client?hl=fr`, bouton officiel rendu par Google) ;
  **uniquement en natif**, @codetrix-studio/capacitor-google-auth. Ne pas
  réutiliser ce plugin sur le web : il s'appuie sur `gapi.auth2`, abandonné
  par Google, et la connexion Google du site était cassée pour cette raison
  (corrigé le 2026-09-27). Les origines `https://www.evly.ch` et
  `https://evly.ch` sont autorisées pour le client OAuth ; `localhost` ne
  l'est pas (le bouton s'affiche en local mais Google refuse la connexion). Rate limiting sur les routes sensibles (express-rate-limit).
- **Fichiers joints** : **depuis le 2026-10-11, sur le disque du serveur suisse** (`lib/storage.ts`, `STORAGE_DIR` =
  `/srv/evly/files`, un dossier par Plan ; `Attachment.url` = `local:<planId>/<uuid>.<ext>`, `publicId` = le même
  chemin, `resourceType` image / video (messages vocaux) / raw comme avant). Miniatures (`?w=`) par **sharp** et MP3 des
  messages vocaux par **ffmpeg**, gardés en cache à côté du fichier ; `destroyFiles` / `purgePlanFiles` /
  `purgeCircleFiles` effacent fichier et variantes. Le fichier rapatrié de Cloudinary l'a été par
  `scripts/migrateFilesToLocal.ts` ; plus de paquet `cloudinary`. En local, les fichiers vont dans `server/storage/`
  (ignoré par git, ffmpeg nécessaire pour les vocaux). Le texte qui suit sur Cloudinary décrit l'ancien
  fonctionnement. Ancien : Cloudinary (upload, download via proxy backend + token
  JWT temporaire pour contourner les limitations mobile/Cloudinary). Depuis le
  2026-09-27 (conformité nLPD) : **l'URL Cloudinary ne sort jamais du serveur**
  (ni dans GET /plans/:id, ni à l'upload). Le client affiche via
  `GET /api/attachments/:id/view?t=<mediaToken>[&w=<largeur>]` (proxy, `w` =
  miniature via transformation Cloudinary) ; `mediaToken` (JWT 12 h,
  `lib/mediaToken.ts`) est fourni par GET/PUT /plans/:id aux seuls
  utilisateurs qui voient le Plan. **Toute suppression de Plan ou de Cercle
  doit appeler `purgePlanFiles`/`purgeCircleFiles` (`lib/cloudinary.ts`)
  AVANT la suppression en base** — sinon les fichiers restent en ligne
  indéfiniment (c'était le cas avant cette date : des fichiers orphelins de
  Plans déjà supprimés existent donc chez Cloudinary). Les identifiants
  Cloudinary de `server/.env` pointent vers un compte **désactivé**
  (« cloud_name is disabled ») : les vrais sont sur Railway, impossible de
  tester Cloudinary en local.
- **Chiffrement des messages** (2026-09-28) : `Message.content` et
  `CirclePollMessage.content` sont chiffrés en base (AES-256-GCM,
  `server/src/lib/messageCrypto.ts`, format `enc1:<base64>`), clé
  `MESSAGE_ENCRYPTION_KEY` (32 octets base64) **sur Railway uniquement**.
  **Toute nouvelle écriture d'un message passe par `encryptMessage`, toute
  lecture renvoyée au client par `withPlainContent`.** Au démarrage,
  `encryptLegacyMessages` (`lib/messageBackfill.ts`) chiffre ce qui est
  encore en clair. Pas de bout en bout : le serveur déchiffre. En local
  (pas de clé), les nouveaux messages sont écrits en clair et les messages
  chiffrés s'affichent « [Message illisible] » — le serveur de prod les
  rechiffre à son prochain démarrage. Perdre ou changer la clé rend les
  messages existants illisibles (pas de rotation prévue). Les emails de
  mention ne contiennent plus le texte du message.
- **Emails** : Resend (vérification email, reset password, rappels de Plan,
  résumé hebdomadaire)
- **SMS** : Twilio (optionnel, invitations)
- **Apps Android / iOS** (2026-10-01) : Capacitor 8, identifiant **`ch.evly.app`**
  (définitif une fois publié ; remplace `com.estelle.app`, jamais publié — anciens
  dossiers sauvegardés dans `~/Desktop/01-EvLY/99_Archives/Projets mobiles (avant
  ch.evly.app)/`). L'app web (`dist`) est embarquée et appelle l'API de prod
  (`.env.production`) ; CORS autorise déjà `https://localhost` (Android) et
  `capacitor://localhost` (iOS). Points clés :
  - **Le CLI Capacitor 8 exige Node ≥ 22** (le Mac a Node 20) : lancer
    `npx -y node@22 node_modules/@capacitor/cli/bin/capacitor sync|run …`
    depuis `client/` (sans changer le Node du système).
  - **Gradle : utiliser le JDK d'Android Studio** (`JAVA_HOME="/Applications/
    Android Studio.app/Contents/jbr/Contents/Home"`), le Java du système (26)
    est trop récent. `./gradlew assembleDebug` (APK de test) /
    `bundleRelease` (AAB signé pour le Play Store).
  - **Signature Android** : clé `~/Documents/estelle-keystore.jks`, mots de
    passe dans `client/android/keystore.properties` (ignoré par git, ne jamais
    le commiter) ; `app/build.gradle` ne signe que si ce fichier existe.
  - **Icônes / écran de démarrage** : sources dans `client/assets/`
    (`icon-only.png`, `icon-foreground.png`, `icon-background.png`,
    `splash*.png`, rendues en Fraunces), générées avec
    `npx -y -p node@22 -p @capacitor/assets@3 capacitor-assets generate
    --iconBackgroundColor '#ea5a2b' --splashBackgroundColor '#0f172a' …`.
    Après génération, **repasser `mipmap-anydpi-v26/ic_launcher*.xml` sans
    inset sur le fond** (l'outil ajoute 16,7 % → anneau pâle autour de
    l'icône) — inset de 8 % sur le premier plan seulement. L'outil réécrit
    aussi `client/icons/` et `public/manifest.webmanifest` (PWA, non branchée).
  - **Encoche / barres système** : `viewport-fit=cover` + marges sur `#root`
    (`index.css`) via `--sa-top|right|bottom|left` = `var(--safe-area-inset-*,
    env(safe-area-inset-*))` — **sur Android, Capacitor fournit les vraies
    valeurs dans `--safe-area-inset-*` et `env()` vaut 0** (constaté sur un
    Galaxy Z Fold6, WebView 154). Tableau de bord en `.app-screen` (100dvh
    moins les marges). Dans les apps, `components/NativeChrome.tsx` peint
    **toujours en bleu nuit** les bandes derrière la barre d'état et les
    boutons de navigation, avec icônes claires (`SystemBars`, Capacitor 8) :
    Android remet son style d'icônes par défaut après l'écran de démarrage,
    impossible de garder des icônes sombres de façon fiable. Sur le site, la
    couleur des marges suit la page. WebView < 140 : marges natives (fond de
    fenêtre `evly_night`). Bouton retour Android : `NativeChrome` émet
    `evly-back`, DashboardPage remonte Plan → Plans → Cercles (ou ferme le
    Plan sur écran large), sinon page précédente ou arrière-plan.
  - **Zoom automatique d'iOS** (2026-11-01, `main.tsx`) : sur iPhone / iPad (site et app), toucher un champ de moins de 16 px
    zoomait toute la page, qui restait zoomée. Le `viewport` reçoit `maximum-scale=1.0` **sur iOS seulement** (Safari laisse quand même
    pincer ; sur Android, cela empêcherait de zoomer). La visionneuse des photos gère son propre zoom.
  - **Suppression du compte** (règle Apple 5.1.1(v), refus du build 46 le 2026-11-01 : l'examinateur ne l'a pas trouvée) : bas de « Mon profil »
    (`ProfileModal`), qui ouvre `DeleteAccountModal` ; depuis le 2026-11-03, **plus dans le menu ☰** (refait : en-tête « Mon profil » avec la photo,
    Contacts / Notifications / Guide, Amélioration / Événement public, Panneau admin, puis Conditions · Confidentialité et info@evly.ch en petit) ;
    « Changer mon mot de passe » aussi dans « Mon profil ». Page publique `/supprimer-mon-compte` et politique de confidentialité mises à jour. Apple demande une vidéo sur un vrai téléphone (connexion →
    option → suppression complète) dans la réponse et dans les notes pour l'examen.
  - **« Agenda » d'un Plan** (2026-10-10, `lib/calendar.ts`) : dans les apps, ouvre l'écran natif
    « Nouvel événement » de l'agenda, pré-rempli (`@ebarooni/capacitor-calendar` 8.7.0,
    `createEventWithPrompt` ; Android : intention d'insertion, sans autorisation ; iPhone :
    EKEventEditViewController, sans accès à l'agenda depuis iOS 17). Textes
    `NSCalendarsUsageDescription` / `NSCalendarsWriteOnlyAccessUsageDescription` dans `Info.plist`.
    Site, ou si l'écran natif échoue : fichier .ics (GET /plans/:id/ical). Avant, les apps
    ouvraient le menu de partage avec le .ics (Google Agenda n'ouvre pas les .ics sur Android).
  - **PDF et ZIP téléchargés sur Android** (2026-12-05, `saveFile` de `lib/saveFile.ts`) : écrits dans le dossier public **Documents › EvLY** (Filesystem `Directory.Documents`, Android 11 et plus, sans autorisation) avec un message qui dit où les trouver (`common.savedToDocuments`) — feuille de route du Déroulé, récapitulatif, procès-verbal, etc. ; avant, ils ne passaient que par le menu de partage. Échec (Android 10) : menu de partage. iPhone et autres fichiers (story, .ics) : menu de partage comme avant. Vérifié sur l'émulateur (fichier remplacé au second téléchargement).
  - **Position approximative seulement sur Android** (2026-12-05, règle Google Play « Minimum Scope Location », en vigueur le
    27.01.2027) : `ACCESS_FINE_LOCATION` retirée de `AndroidManifest.xml` (ajoutée en 1.0.56 pour « Me localiser ») ; dans l'app Android,
    `locateMe` de `DiscoverMap` fait un seul relevé sans haute précision (`coarseOnly`, cercle d'environ 2 km). iPhone et site inchangés.
    Plus tard (cible Android 17) : le « bouton de localisation » de Google rendrait la précision sans déclaration.
  - **Liens vers le site** (fiche Découvrir, brochure, confidentialité) :
    `lib/siteUrl.ts` → URL absolue www.evly.ch dans les apps (ouverte dans le
    navigateur du téléphone), relative sur le web.
  - **Connexion Google et Apple dans les apps** (activées le 2026-11-14, `@capgo/capacitor-social-login`) : bouton Google dans les deux
    apps (`VITE_GOOGLE_NATIVE=1`, `VITE_GOOGLE_IOS_CLIENT_ID` dans `.env.production`) et **« Continuer avec Apple »** sur iPhone seulement
    (`NATIVE_APPLE_ENABLED`, au-dessus de Google, règle 4.8). Google Cloud (projet « Estelle », numéro 556163299545) : clients OAuth web,
    **iOS** (`…-m94bq6i0sn6fptou11cj8o4mast6d1aa`, schéma inversé dans `Info.plist`) et **deux clients Android** `ch.evly.app` (SHA-1 de la clé
    d'envoi `5A:24:…:6B` et de la **clé de signature Google Play** `CC:92:…:E9`) ; écran de consentement **en production**, branding validé
    (domaine evly.ch vérifié dans Search Console, adresse d'assistance info@evly.ch, compte Google `info@evly.ch` propriétaire du projet).
    Serveur : `/auth/google` accepte les audiences `GOOGLE_CLIENT_ID` + `GOOGLE_IOS_CLIENT_ID` et refuse un email non vérifié ; **`/auth/apple`**
    (`lib/appleAuth.ts`) vérifie le jeton d'identité (clés publiques d'Apple, `aud` = `ch.evly.app`), retrouve le compte par `User.appleId` puis par
    email vérifié, sinon le crée (prénom et nom envoyés par l'app : Apple ne les donne qu'à la première connexion), échange le code d'autorisation
    contre un jeton de rafraîchissement gardé **chiffré** (`User.appleRefreshToken`, migration `20261129100000_apple_signin`) et le **révoque à la
    suppression du compte** (`accountDeletion.ts`, exigence d'Apple). Apple Developer : « Sign In with Apple » activé sur `ch.evly.app`, clé
    **`GZ968T9G59`** (fichier `~/Documents/Clés EvLY/AuthKey_GZ968T9G59.p8`, aussi dans le gestionnaire de mots de passe), adresses d'envoi
    `evly.ch`, `noreply@evly.ch`, `info@evly.ch` déclarées pour le relais des adresses masquées (SPF vert). Variables du serveur : `APPLE_CLIENT_ID`,
    `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY_B64`, `GOOGLE_IOS_CLIENT_ID`. Signature iPhone : `com.apple.developer.applesignin` = `Default`
    dans `App.entitlements` **et** dans `ent.plist` de la signature manuelle. Pas de connexion Apple sur le site ni sur Android. Une personne qui
    masque son email chez Apple reçoit une adresse relais : pas de rapprochement automatique avec un compte existant.
  - **Notifications push** (2026-10-01) : Firebase Cloud Messaging, projet
    Firebase **`evly-23d40`** (« EvLY »), clé APNs `.p8` (Key ID `3C84P5R6S4`)
    importée dans Firebase **comme clé de développement ET de production** (Paramètres du projet › Cloud Messaging ›
    app `ch.evly.app` ; jusqu'au 2026-10-28 elle n'était qu'en développement : aucun iPhone App Store / TestFlight ne
    recevait de push, erreur `messaging/third-party-auth-error` « Invalid APNs credential » ; fichier
    `~/Downloads/AuthKey_3C84P5R6S4.p8`, Team ID `LDRKKV8GR7`). Un essai à blanc (`send(msg, true)`) ne va pas jusqu'à Apple :
    tester par un vrai envoi. Fichiers de config **non commités** :
    `android/app/google-services.json` et `ios/App/App/GoogleService-Info.plist`
    (à re-télécharger depuis la console Firebase si besoin). Serveur :
    `lib/push.ts` — **toute notification passe par `notifyUser(io, userId, n)`**
    (événement socket `notification` + push), jamais `io.to('user:…').emit
    ('notification')` directement. Texte construit par `pushContent` (testé) :
    **jamais le contenu d'un message**, seulement qui / où ; `data.url` = lien
    interne (`/dashboard?planId=…`, `?circleId=…&pollId=…`, `?circleId=…`),
    regroupement par Plan/sondage (`threadId` de l'iPhone seulement ; **depuis le 2026-11-24, plus de `tag` Android, de `collapseKey` ni d'`apns-collapse-id`** : ils faisaient remplacer la notification précédente du même Plan, et seule la dernière restait sur l'écran verrouillé). Clé du
    compte de service dans `FIREBASE_SERVICE_ACCOUNT_B64` (JSON en base64, sur
    Railway uniquement : en local, rien n'est envoyé). Table **PushToken**
    (jeton unique, rattaché au dernier compte connecté sur l'appareil) ; routes
    POST/DELETE `/api/push/token` ; jetons expirés supprimés à l'envoi. Client :
    `lib/push.ts` appelle le plugin natif via `registerPlugin` (la version web de
    `@capacitor-firebase/messaging` importerait le SDK Firebase dans le site) ;
    autorisation demandée à la connexion (`AuthContext`), jeton retiré à la
    déconnexion, toucher une notification navigue vers `data.url`
    (`NativeChrome`). App ouverte : pas de bannière système
    (`presentationOptions: []`), la notification s'affiche dans l'app. Android :
    petite icône `drawable/ic_stat_evly`, couleur `evly_coral`. iOS :
    `App.entitlements` (`aps-environment`), mode d'arrière-plan
    `remote-notification`, relais APNs dans `AppDelegate.swift`.
  - **Publication sur les stores** (préparée le 2026-10-02) : version
    **1.0.0** (Android `versionName` / `versionCode` 1 ; iOS `MARKETING_VERSION`
    / `CURRENT_PROJECT_VERSION` 1) — incrémenter le code de build à chaque envoi.
    **2026-10-04 : version 1.0.2** sur les deux plateformes (Android `versionCode` 3, AAB
    `evly-1.0.2-(3).aab` dans le dossier de publication ; iOS build 3 envoyé à App Store Connect,
    à soumettre après la validation de la 1.0.0 — build 2, en cours d'examen à cette date).
    iOS **build 4** (même jour) = build 3 + liens d'application.
    **Version 1.0.3** (2026-10-04, soir) : Android `versionCode` 4 (`evly-1.0.3-(4).aab`), iOS
    build 5 envoyé — Plan express, démo, page de connexion allégée, « Qui apporte quoi ? »
    (quantité, modifier, retirer), informations importantes, suggestions.
    **Version 1.0.4** (2026-10-05) : Android `versionCode` 5 (`evly-1.0.4-(5).aab`), iOS build 6
    envoyé — Plans récurrents, planning des bénévoles, étiquette de suppression du Plan.
    **Version 1.0.5** (même jour) : Android 6, iOS build 7 — fiche du Plan en cartes sur téléphone.
    **Version 1.0.6** (2026-10-05, soir) : Android `versionCode` 7 (`evly-1.0.6-(7).aab`), iOS build 8
    envoyé — barre d'actions, mode silencieux, fenêtre des membres, récapitulatif PDF.
    **Version 1.0.7** (2026-10-05, nuit) : Android `versionCode` 8 (`evly-1.0.7-(8).aab`), iOS build 9
    envoyé — corrections de sécurité (invitations, dépendances).
    **Version 1.0.8** (2026-10-07) : Android `versionCode` 9 (`evly-1.0.8-(9).aab`), iOS build 10 envoyé —
    Père Noël secret, Killer, équipes et tournoi, cagnotte, messages vocaux (autorisation micro), calendrier,
    story, appareil photo dans le chat (la 1.0.0 est en ligne sur l'App Store depuis le 2026-10-06).
    **Version 1.0.9** (2026-10-08) : Android `versionCode` 10 (`evly-1.0.9-(10).aab`), iOS build 11 envoyé — le
    mot piège, listes triées par activité, suppression de ses photos (corbeille sur téléphone, visionneuse du
    chat), phrase pour rejoindre un Plan.
    **Version 1.0.10** (2026-10-09) : Android `versionCode` 11 (`evly-1.0.10-(11).aab`), iOS build 12 envoyé — liste
    d'attente, fonctions rangées par catégorie, votants visibles, clavier du chat, match de groupe, « Qui s'y colle ? ».
    **Version 1.0.11** (2026-10-09, soir) : Android `versionCode` 12 (`evly-1.0.11-(12).aab`), iOS build 13 envoyé —
    Assemblée, guide d'utilisation refait, conditions d'utilisation v4 (acceptation redemandée).
    **Version 1.0.12** (2026-10-10) : Android `versionCode` 13 (`evly-1.0.12-(13).aab`), iOS build 14 envoyé — 4 langues
    (allemand, italien, anglais), quiz en direct, « Agenda » natif (autorisation agenda iOS), retour à la ligne dans le
    chat, cœur rouge des matchs, noms de fichiers accentués.
    **Version 1.0.13** (2026-10-11) : Android `versionCode` 14 (`evly-1.0.13-(14).aab`), iOS build 15 envoyé — **API en
    Suisse (`https://api.evly.ch`, Infomaniak)**, « En bref », message de fin du match. Les versions antérieures passaient par
    un relais Railway, supprimé le 2026-10-18 : elles ne se connectent plus.
    **Version 1.0.14** (2026-10-11, soir) : Android `versionCode` 15 (`evly-1.0.14-(15).aab`), iOS build 16 envoyé — fonction
    « Bénévoles » renommée « Planning », lignes de programme à 0 personne (le récapitulatif PDF complet est côté serveur).
    **Version 1.0.15** (2026-10-12) : Android `versionCode` 16 (`evly-1.0.15-(16).aab`), iOS build 17 envoyé — « En transports
    publics » (horaires OJP, détail du trajet, voyages partagés), sondages de dates sur la carte du Cercle et « Pas disponible »
    en un geste, dates ajoutées à un sondage par son créateur, « En bref » qui résume plusieurs postes.
    **Version 1.0.16** (2026-10-13) : Android `versionCode` 18 (`evly-1.0.16-(18).aab`, remplace le 17), iOS build 19 envoyé (remplace le 18) — Plan pour plusieurs
    Cercles, Mode annonce (affiche, liste des participants réservée), nouvelle fenêtre de création (début, fin, lieu obligatoires),
    transports publics par adresse ou lieu, suppression des sondages, annulation d'un Plan notifiée, « Tout effacer » de la cloche.
    **Version 1.0.17** (2026-10-14) : Android `versionCode` 19 (`evly-1.0.17-(19).aab`), iOS build 20 envoyé — photos de profil et
    de Cercle, affiche du Plan (Mode annonce avec « Photos et fichiers »), participants dans l'ordre d'arrivée, bouton retour
    Android qui ferme d'abord les fenêtres, Plan multi-Cercles ouvert dans le bon Cercle, « En bref » en bouton gris.
    **Version 1.0.18** (2026-10-15) : Android `versionCode` 20 (`evly-1.0.18-(20).aab`), iOS build 21 envoyé — cartes des Cercles
    (photo 2:1, dégradé de couleur), photo à la création du Cercle, tri « Activité / Date » des Plans, bouton « Ajouter une affiche »
    toujours présent, départ mémorisé repris dans les Trajets, Plan en plein écran (grand écran).
    **Version 1.0.19** (2026-10-15) : Android `versionCode` 21 (`evly-1.0.19-(21).aab`), iOS build 22 envoyé — discussion du Cercle,
    Plans terminés en lecture seule 24 h (notification 4 h avant la suppression), suivi du stockage (admin).
    **2026-10-16 : 1.0.19 refusée par Apple** (5.1.1 textes d'autorisation, 2.1 discussion vide) → **iOS build 23** : textes
    caméra / contacts / photos / micro / agenda réécrits **avec un exemple**, et traduits dans `ios/App/App/{fr,en,de,it}.lproj/
    InfoPlist.strings` (groupe localisé ajouté au projet Xcode ; dossier `ios/` non commité). `NSContactsUsageDescription` ajouté :
    l'écran natif « Ajouter à l'agenda » (EKEventEditViewController) propose les contacts pour inviter. Compte de démo : discussions
    des Cercles remplies (`demoAccount.ts`, lancé **sur le serveur** : `cd /srv/evly/app/server`, `. /etc/evly/database.env`).
    **Version 1.0.20** (2026-10-17) : Android `versionCode` 22 (`evly-1.0.20-(22).aab`), iOS build 24 envoyé — enregistrer les photos des
    chats, 16 réactions dans les discussions de Cercle (qui se referment d'un toucher à côté), plus de pastille de couleur sur la carte du
    Cercle (couleur dans les paramètres), nouvelle démo (7 Cercles).
    **Version 1.0.21** (2026-10-18) : Android `versionCode` 23 (`evly-1.0.21-(23).aab`), iOS build 25 envoyé — « Y aller avec un Cercle »
    depuis un Plan en Mode annonce, Mode annonce rangé dans Fonctions › Organiser.
    **Version 1.0.22** (2026-10-19) : Android `versionCode` 24 (`evly-1.0.22-(24).aab`), iOS build 26 envoyé — commentaires et
    « Tâche terminée » du planning, 16 réactions dans tous les chats (sondages compris), liste des Cercles avec tri Activité / Date,
    recherche et boutons compacts, lien de la brochure professionnels.
    **Version 1.0.23** (2026-10-20) : Android `versionCode` 25 (`evly-1.0.23-(25).aab`), iOS build 27 envoyé — mise en forme de la
    description et des informations importantes (5 000 caractères), messages quand un champ manque, boutons Accepter / Refuser
    des demandes d'adhésion écartés (refus confirmé), convocation à l'assemblée avec retours à la ligne.
    **Version 1.0.24** (2026-10-21) : Android `versionCode` 26 (`evly-1.0.24-(26).aab`), iOS build 28 envoyé — « Mes contacts » (fiche
    d'une personne, inviter depuis ses contacts), bandeau « Pas de connexion » (plus de déconnexion sans réseau), total et date des
    dépenses, souligné dans la mise en forme.
    **Version 1.0.25** (2026-10-21, soir) : Android `versionCode` 27 (`evly-1.0.25-(27).aab`), iOS build 29 envoyé — « Je suis dispo »
    (bloc « Qui est dispo ? », pastille verte, « Lancer un Plan », réglages du Cercle et des notifications).
    **Version 1.0.26** (2026-10-22) : Android `versionCode` 28 (`evly-1.0.26-(28).aab`), iOS build 30 envoyé — nouvelles valeurs
    par défaut (Cercle : admission par les organisateurs, « Je suis dispo » coupé, suppression par le créateur ; Plan : suppression
    par le créateur), « Plan proposé dès » dans « Je suis dispo », activités affichées avec leur nom.
    **Version 1.0.27** (2026-10-23) : Android `versionCode` 29 (`evly-1.0.27-(29).aab`), iOS build 31 envoyé — Découvrir (sorties et
    événements publics, « Poster un événement public » prochainement), conditions d'utilisation v5, agenda des postes du planning,
    calendrier avec un point par Plan et des traits pour les Plans sur plusieurs jours.
    **Version 1.0.28** (2026-10-23) : Android `versionCode` 30 (`evly-1.0.28-(30).aab`), iOS build 32 envoyé — publier un Plan dans
    Découvrir (comptes autorisés), « S'inscrire » sur les annonces, colonne du Cercle simplifiée (bouton « Créer » unique), retour dans le
    Plan créé (et non le sondage resté ouvert).
    **Version 1.0.29** (2026-10-24) : Android `versionCode` 31 (`evly-1.0.29-(31).aab`), iOS build 33 envoyé — fiche du Plan sur
    téléphone plus contrastée (en-tête en carte arrondie et ombrée sur fond `slate-100`, rubriques `shadow-md`, réponses non choisies
    blanches bordées de leur couleur), menu « Créer » du Cercle sur fond assombri, avertissement de Découvrir déplacé (bas de page +
    rappel dans « Y aller avec un Cercle »), événement de Découvrir sur plusieurs jours → Plan proposé aujourd'hui (`outingStart`),
    écran d'attente (logo dans `#root` de `index.html`), bouton Google en fondu.
    **Version 1.0.30** (2026-10-24) : Android `versionCode` 32 (`evly-1.0.30-(32).aab`), iOS build 34 envoyé — « Qui voit ce Plan ? »
    (Cacher à… avec « C'est une surprise » en option, Réservé à…), sondages de dates cachés sans surprise, présences et procurations de
    l'Assemblée au-dessus de l'ordre du jour.
    **Version 1.0.31** (2026-10-24) : Android `versionCode` 33 (`evly-1.0.31-(33).aab`), iOS build 35 envoyé — règles « Qui ajoute des
    photos et fichiers » et « Qui invite des personnes extérieures », retirer quelqu'un d'un Plan ou d'un Cercle, fenêtre « Inviter » au Plan
    ou au Cercle.
    **Version 1.0.32** (2026-10-24) : Android `versionCode` 34 (`evly-1.0.32-(34).aab`), iOS build 36 envoyé — menu « Créer » avec
    Plan standard / Plan spécifique (8 types préréglés), révélation du Père Noël secret qui termine le Plan.
    **Version 1.0.33** (2026-10-25) : Android `versionCode` 35 (`evly-1.0.33-(35).aab`), iOS build 37 envoyé — Découvrir : idées de
    sorties en tuiles par catégorie, nouvelles catégories, adresses, « Masquer » pour les administrateurs (les apps ≤ 1.0.32 ne reçoivent que
    les anciens types de lieux : GET /api/discover sans `v=2`, `LEGACY_KINDS`).
    **Version 1.0.34** (2026-10-25) : Android `versionCode` 36 (`evly-1.0.34-(36).aab`), iOS build 38 envoyé — liens qui ouvrent l'app
    (validation d'email, invitations) : `NativeChrome` relisait `getLaunchUrl` à chaque changement de page (effet dépendant de `navigate`),
    ce qui ramenait sans cesse sur le lien (« Lien invalide ou expiré », boutons sans effet) ; lecture unique, doublons ignorés 3 s.
    **Version 1.0.35** (2026-10-25) : Android `versionCode` 37 (`evly-1.0.35-(37).aab`), iOS build 39 envoyé — rattrapage au retour dans
    l'app : `refreshAll` de DashboardPage émet `evly-resync` (`hooks/useResync.ts`), écouté par les écrans qui chargent leurs propres
    données (sondages d'un Cercle, discussion du Cercle, sondage ouvert, covoiturage, dépenses, quiz) ; **tout nouvel écran de ce genre doit
    l'utiliser**. La liste des sondages d'un Cercle se recharge aussi quand sa carte change (`pollCount`, `lastActivityAt`).
    **Version 1.0.36** (2026-10-25) : Android `versionCode` 38 (`evly-1.0.36-(38).aab`), iOS build 40 envoyé — Découvrir par lieu et rayon
    dans toute la Suisse (ville, village ou « Autour de moi », 10 / 25 / 50 km, distances) ; autorisation de position approximative
    (Android `ACCESS_COARSE_LOCATION`, iOS `NSLocationWhenInUseUsageDescription` en 4 langues).
    **Version 1.0.37** (2026-10-26) : Android `versionCode` 39 (`evly-1.0.37-(39).aab`), iOS build 41 envoyé — Découvrir : photos
    des événements Eventfrog, recherche par canton ou région, position arrondie par l'app ; chats : appui long sur une photo pour réagir,
    emojis seuls en grand, bouton 😊 sur ordinateur.
    **Version 1.0.38** (2026-10-27) : Android `versionCode` 40 (`evly-1.0.38-(40).aab`), iOS build 42 envoyé — Tâches (lots, responsables,
    échéances, dépendances), Déroulé (programme de la soirée, « +15 min », feuille de route PDF), Idées (brainstorming projeté).
    **Version 1.0.39** (2026-10-29) : Android `versionCode` 41 (`evly-1.0.39-(41).aab`), iOS build 43 envoyé — Découvrir « Plusieurs dates »
    (séries Eventfrog) et vernissages d'un jour, onglets du Plan sur une ligne qui défile, champ des informations importantes qui grandit
    et « Agrandir », Idées en plein écran stable, tâches dans « En bref », « Transformer en tâche » complet avec nouveau lot, lots repliés,
    « Créer un poste » depuis le Déroulé, Déroulé / Tâches / Idées dans le récapitulatif PDF.
    **Version 1.0.40** (2026-10-29) : Android `versionCode` 42 (`evly-1.0.40-(42).aab`), iOS build 44 envoyé — campagne Père Noël secret
    (carte sous le formulaire de connexion, page `/pere-noel`), démo « Que veux-tu découvrir ? » (un exemple par type de Plan, démo à 4
    Cercles), sources des inscriptions (`?src=`), ouverture directe de `/demo` corrigée.
    **Version 1.0.41** (2026-11-01) : Android `versionCode` 43 (`evly-1.0.41-(43).aab`), iOS build 45 envoyé — Assemblée : pointage par
    code et QR code, liste de présence, vote dans l'ordre du jour, point en grand, vote sans téléphone (isoloir, papier), aide, description et
    notes du PV mises en forme ; visionneuse des photos des chats (défiler, zoomer) ; démo (exemples sur la page principale, assemblée jouable).
    **Version 1.0.42** (2026-11-01) : Android `versionCode` 44 (`evly-1.0.42-(44).aab`), iOS build 46 envoyé — rubrique Membres par groupe
    avec « Pas encore répondu » et relance, assemblée « Réservé à… », session rechargée entre onglets.
    **2026-11-01 : build 46 refusé par Apple** (5.1.1(v), suppression du compte introuvable) → **iOS build 47** (même version 1.0.42) :
    « Supprimer mon compte » aussi dans « Mon profil », plus de zoom automatique d'iOS sur les champs.
    **Version 1.0.43** (2026-11-02) : Android `versionCode` 45 (`evly-1.0.43-(45).aab`), iOS build 48 envoyé — capsule temporelle,
    Plan mystère, gagnant du match au plus de oui, France voisine dans Découvrir. (Profil App Store : `~/Library/Developer/Xcode/UserData/
    Provisioning Profiles/<uuid>.mobileprovision`, nommé « iOS Team Store Provisioning Profile: ch.evly.app », lu avec `security cms -D`.)
    **Version 1.0.44** (2026-11-03) : Android `versionCode` 46 (`evly-1.0.44-(46).aab`), iOS build 49 envoyé — retour visuel au toucher et
    barre « en cours », onglet Jour J (Déroulé + Planning), grand écran des Tâches et du Jour J, tâches numérotées, ordre Idées / Tâches / Jour J,
    thème mis en évidence dans la projection des Idées, « En bref » seulement sur la carte du Plan, mes capsules dans « Tous mes plans ».
    **Version 1.0.45** (2026-11-03) : Android `versionCode` 47 (`evly-1.0.45-(47).aab`), iOS build 50 envoyé — parcours simplifié : premier
    lancement « Que veux-tu faire ? », « + Nouveau Plan » avec « Avec qui ? » et « Inviter » après la création, lieu « À définir », Trajets / Votes /
    Dépenses rangés sous « + Ajouter » tant qu'ils sont vides, « Tu viens ? » ; limites des capsules, Plan mystère réservé au créateur.
    **Version 1.0.46** (2026-11-03) : Android `versionCode` 48 (`evly-1.0.46-(48).aab`), iOS **build 52** envoyé (le 51 n'avait pas la correction
    du menu ☰) — moins de boutons (« + Créer » unique, calendrier dans « Tous mes plans », Contacts dans le menu ☰, en-tête du Plan « Inviter » /
    « Modifier » / ⋯), menu ☰ allégé (en-tête « Mon profil », mot de passe et suppression du compte dans « Mon profil »).
    **Version 1.0.47** (2026-11-04) : Android `versionCode` 49 (`evly-1.0.47-(49).aab`), iOS build 53 envoyé — bouton « Créer » remis en
    bas de la liste des Plans, « Mes Plans » sans invitation dans le Cercle, Plan surprise avec « Juste un lien », plus de carte « sélectionnée »
    sur téléphone, bouton retour qui ferme les menus, « Inviter » dans Membres, boutons des postes du Planning espacés.
    **Version 1.0.48** (2026-11-06) : Android `versionCode` 50 (`evly-1.0.48-(50).aab`), iOS build 54 envoyé — Fournisseurs (frise des étapes,
    carnet du Cercle, montants et documents pour les organisateurs), fonctions rangées par usage (Pratique, Préparer en équipe, Association et
    public), « Père Noël secret (Secret Santa) », carte de Noël de la page de connexion dès le 6 novembre, Cercle refermé d'un second clic.
    **Version 1.0.49** (2026-11-09) : Android `versionCode` 51 (`evly-1.0.49-(51).aab`), iOS build 55 envoyé — Organisations (rôles, droits, « Pour qui ? »,
    sondages pour plusieurs Cercles, annonces, Discussion gardée 3 mois et photos 1 mois).
    **Version 1.0.50** (2026-11-11) : Android `versionCode` 52 (`evly-1.0.50-(52).aab`), iOS build 56 envoyé — Organisations : rôle choisi en
    acceptant, fiche des personnes, rôles ajoutés après la création, en-tête du bloc ; nouveau code d'accès, nom de famille visible sur choix,
    plusieurs tâches par idée, grand écran des Fournisseurs.
    **Version 1.0.51** (2026-11-13) : Android `versionCode` 53 (`evly-1.0.51-(53).aab`), iOS build 57 envoyé — réponses visibles dans le chat
    avec citation (et réponse à une réponse), accompagnants, date et heure dans la cloche, plus de fenêtre « Inviter » après la création,
    Idées plus rapides, cockpit des Organisations, Matériel (inventaire, réservations, sortie et retour).
    **Version 1.0.52** (2026-11-14) : Android `versionCode` 54 (`evly-1.0.52-(54).aab`), iOS build 58 envoyé — consultation sans réseau
    (dernières infos gardées dans le téléphone, prochains Plans enregistrés d'avance, affiche comprise), outils du Cercle (fournisseurs et matériel
    à activer), réservation du matériel avec dates de prise et de retour pour plusieurs objets, bouton OK du calendrier.
    **Version 1.0.53** (2026-11-14) : Android `versionCode` 55 (`evly-1.0.53-(55).aab`), iOS **build 60** envoyé (le 59 avait le fournisseur Apple coupé dans `capacitor.config.ts`, `SocialLogin.providers.apple`) — **connexion avec Apple (iPhone) et
    avec Google (deux apps)**, Père Noël secret (« organise aussi le tien », image de la révélation à partager, « Nouvel An ensemble »), capsules
    repliables. Nouveau profil App Store avec « Sign in with Apple » : `1414f4c8-d486-46d1-b718-921b9482d5a2.mobileprovision` (l'ancien `c1bdcf3b…`
    ne l'a pas) ; obtenu par un export local (`destination export`) avec `-allowProvisioningUpdates`.
    **Version 1.0.54** (2026-11-14) : Android `versionCode` 56 (`evly-1.0.54-(56).aab`), iOS build 61 envoyé — Découvrir : carte swisstopo
    (« Liste | Carte »), « Y aller avec un Cercle » sur les idées de sorties, plein air, hiver, bars et discothèques, Suisse Tourisme (balades et
    randonnées), « Près de … » pour les lieux sans adresse.
    **Version 1.0.55** (2026-11-15) : Android `versionCode` 57 (`evly-1.0.55-(57).aab`), iOS build 62 envoyé — photos des Cercles nettes
    (grande taille sur les écrans Retina, voile seulement sous le texte), photos de Cercle et de profil qui s'ouvrent en grand en haute
    définition, téléphone en paysage avec une colonne à la fois, bouton « Me localiser » sur la carte de Découvrir.
    **Version 1.0.56** (2026-11-15) : Android `versionCode` 58 (`evly-1.0.56-(58).aab`), iOS build 63 envoyé — « Me localiser » précis
    (position fraîche affinée jusqu'à 30 m ; Android demande aussi `ACCESS_FINE_LOCATION`), devis, montants et documents des fournisseurs
    visibles par tous les participants si les organisateurs le choisissent.
    **Version 1.0.57** (2026-11-16) : Android `versionCode` 59 (`evly-1.0.57-(59).aab`), iOS build 64 envoyé — carte de Découvrir sous les
    fenêtres des filtres, date sur la fiche d'un événement touché sur la carte, paiements des fournisseurs retirés du cockpit.
    **Version 1.0.58** (2026-11-17) : Android `versionCode` 60 (`evly-1.0.58-(60).aab`), iOS build 65 envoyé — cloche détaillée et changements
    entourés d'orange dans les Plans, adresse des événements, restaurants par spécialité (clients `v=5`), idées de sorties en 5 groupes avec filtres
    rapides, carte qui garde la sélection.
    **Version 1.0.59** (2026-11-18) : Android `versionCode` 61 (`evly-1.0.59-(61).aab`), iOS build 66 envoyé — l'app rouvre sur les Cercles
    (la 1.0.58 affichait la connexion à chaque relance), session de 30 jours renouvelée, « Se déconnecter de tous les appareils ».
    **Version 1.0.60** (2026-11-21) : Android `versionCode` 62 (`evly-1.0.60-(62).aab`), iOS build 67 envoyé — Organisations : administrateurs
    nommés et retirés par vote, quitter la direction ou l'Organisation ; Documents des Tâches (PDF, Word, Excel, photos, ZIP) ; image d'un
    événement de Découvrir ouverte en grand.
    **Version 1.0.61** (2026-11-23) : Android `versionCode` 63 (`evly-1.0.61-(63).aab`), iOS build 68 envoyé — album souvenir (photos de la
    soirée par un lien ou un QR code, sans compte, 7 jours), affiche A4 avec le QR code.
    **Version 1.0.62** (2026-11-24) : Android `versionCode` 64 (`evly-1.0.62-(64).aab`), iOS build 69 envoyé — conformité : polices servies par
    evly.ch, page Mentions légales (menu ☰), case « J'ai 16 ans ou plus » (inscription et conditions d'utilisation).
    **Version 1.0.63** (2026-11-24) : Android `versionCode` 65 (`evly-1.0.63-(65).aab`), iOS build 70 envoyé — album : « Retour au Plan », prénom
    du compte, album dans « En bref » et le résumé copié.
    **Version 1.0.64** (2026-12-01) : Android `versionCode` 66, iOS build 71 envoyé — **abandonnée, ne pas publier** : elle contient l'écran
    noir de l'onglet Infos (`AlbumCard`). Remplacée par la 1.0.65.
    **Version 1.0.65** (2026-12-01) : Android `versionCode` 67 (`evly-1.0.65-(67).aab`), iOS build 72 envoyé — « Plan » devient « événement »,
    Découvrir dans toute la France (recherche par région, carte IGN), covoiturage à plusieurs, albums souvenirs dans le Cercle, session qui ne
    revient plus à l'ancien compte, écran noir de l'onglet Infos corrigé.
    **Version 1.0.66** (2026-12-01) : Android `versionCode` 68 (`evly-1.0.66-(68).aab`), iOS build 73 envoyé — photos enregistrées
    directement dans la galerie (plus de ZIP sur téléphone), compteur de points (fenêtre simplifiée, saisie d'un nombre de points),
    championnat en manches et joueurs ajoutés à la main, idées de sorties dans toute la France.
    **Version 1.0.67** (2026-12-03) : Android `versionCode` 69 (`evly-1.0.67-(69).aab`), iOS build 74 envoyé — « Aide » (vidéos, guide) dans le
    menu ☰, Déroulé (heure précise, en parallèle, programme des invités ou préparation, responsables prévenus, rappel 1 h avant, « Mes moments »,
    agenda, « En bref »), carte swisstopo gardée près de la frontière dans Découvrir.
    **Version 1.0.68** (2026-12-05) : Android `versionCode` 70 (`evly-1.0.68-(70).aab`), iOS build 75 envoyé — brouillons des chats, « Voir
    l'événement » et affiche dans Découvrir, plus de « 00:00 », album partagé par WhatsApp, PDF et ZIP dans Documents › EvLY sur Android.
    **Version 1.0.69** (2026-12-06) : Android `versionCode` 71 (`evly-1.0.69-(71).aab`), iOS build 76 envoyé — enregistrement des photos de
    l'album sur le site (fetch d'une adresse `data:` bloqué par la CSP), chat sans bande blanche avec le clavier ouvert et retour au dernier message,
    position approximative seulement sur Android (à publier avant le 27.01.2027).
    **Version 1.0.70** (2026-12-07) : Android `versionCode` 72 (`evly-1.0.70-(72).aab`), iOS **build 79** envoyé (77 et 78 remplacés) — album sans événement
    (`/nouvel-album`, sans compte 100 photos / 3 jours), film de la soirée, nouvelles photos sans doublons, filtre par personne, choix des photos,
    photos nommées « événement - prénom - numéro » (sans emoji), film sans prénom, choix de plusieurs personnes.
    **Version 1.0.71** (2026-12-07) : Android `versionCode` 73 (`evly-1.0.71-(73).aab`), iOS build 80 envoyé — film de la soirée encodé image par
    image (MP4 1080 × 1920, durée complète au partage), « Enregistrer dans mes photos » pour le film.
    Signature iPhone : passer l'**empreinte** du certificat à `codesign`
    (`security find-identity -v -p codesigning`), le nom avec « é » est mal lu par le shell.
    Envoi iPhone : construire l'archive dans un dossier temporaire ; une archive copiée par le Finder
    reçoit des attributs étendus qui font échouer `codesign --verify`.
    iPhone uniquement (`TARGETED_DEVICE_FAMILY = 1`), `ITSAppUsesNonExemptEncryption`
    = NON et textes d'autorisation caméra / photos / micro dans `Info.plist`
    (sans eux, le sélecteur de fichiers de la WebView plante sur iPhone).
    Première version **sans connexion Google** (donc sans « Sign in with
    Apple »). Compte Google Play **personnel récent** : test fermé obligatoire
    (12 testeurs, 14 jours) avant la production. Page publique exigée par
    Google : `/supprimer-mon-compte` (`DeleteAccountInfoPage`). Normes de sécurité des enfants (déclaration Google obligatoire pour les applis « Réseaux sociaux ») : `/securite-enfants` (`ChildSafetyPage`, contact info@evly.ch). Compte de
    démonstration pour les vérificateurs : `server/scripts/demoAccount.ts`
    (écrit en **production**, `--confirm` obligatoire ; à relancer avant chaque
    soumission, les Plans expirent ; ne nettoie pas les éventuelles photos
    Cloudinary envoyées par un vérificateur). Textes des fiches, captures,
    icône, bannière, AAB et identifiants de démo : dossier
    `~/Desktop/01-EvLY/04_Publication_stores/` sur le Mac de l'utilisateur (dossier synchronisé avec Google Drive,
    rangé le 2026-10-16 : `Android/` = dernier AAB, `iOS/Signature (ent.plist, export.plist)` = droits et options d'envoi
    iPhone, `Captures stores (1.0.54)/` — refaites le 2026-11-14 avec Découvrir et Secret Santa, sources et LISEZMOI dans `03_Marketing/05_Captures_app/Captures stores (sources)/`). Charte graphique : `~/Desktop/01-EvLY/02_Charte_graphique/` ; marketing :
    `03_Marketing/` (associations, réseaux sociaux, vidéos, captures) ; anciennes versions : `99_Archives/`.
    **Envoi iPhone (équipe Apple `LDRKKV8GR7`)** — validé le 2026-10-02 (build 1
    envoyé) : aucun iPhone n'est enregistré dans le compte, donc la signature
    automatique (« développement ») échoue à l'archive, et la signature
    manuelle refuse le profil App Store géré par Xcode. Procédure :
    1. `xcodebuild -project App.xcodeproj -scheme App -configuration Release
       -destination 'generic/platform=iOS' -archivePath … CODE_SIGNING_ALLOWED=NO archive` ;
    2. copier le profil « iOS Team Store Provisioning Profile: ch.evly.app »
       (`~/Library/Developer/Xcode/UserData/Provisioning Profiles/`) en
       `App.app/embedded.mobileprovision` ;
    3. `codesign --force --timestamp --generate-entitlement-der --sign "Apple
       Distribution: André Martins (LDRKKV8GR7)"` sur chaque `Frameworks/*.framework`,
       puis sur `App.app` avec `--entitlements` (application-identifier
       `LDRKKV8GR7.ch.evly.app`, team-identifier, **`aps-environment` =
       production**, `com.apple.developer.associated-domains` = [`applinks:www.evly.ch`],
       `get-task-allow` false, `beta-reports-active` true) ;
    4. `xcodebuild -exportArchive -allowProvisioningUpdates` avec `method
       app-store-connect`, `signingStyle automatic`, `destination upload`.
    Une signature locale « - » (ad hoc) est refusée à l'envoi ; une archive
    non signée exportée telle quelle perd `aps-environment` (plus de push).
    Le certificat « Apple Distribution » est dans le trousseau du Mac (créé
    dans Xcode → Réglages → Comptes → Gérer les certificats).
  - **Liens d'application** (2026-10-03) : les liens `https://www.evly.ch` vers
    `/rejoindre`, `/invitation`, `/dashboard`, `/verify-email`, `/reset-password`,
    `/confirmer-email` ouvrent l'app si elle est installée. Android : intent-filter
    `autoVerify` dans `AndroidManifest.xml` + `client/public/.well-known/assetlinks.json`
    (empreintes SHA-256 : **clé de signature Google Play** — lue sur l'APK installé
    depuis le Play Store avec `apksigner verify --print-certs`, signataire V3.0 —,
    clé d'envoi `~/Documents/estelle-keystore.jks` et clé de debug ; toute nouvelle
    clé doit y être ajoutée). iPhone : `.well-known/apple-app-site-association`
    (appID `LDRKKV8GR7.ch.evly.app`), « Associated Domains » activé sur l'identifiant
    `ch.evly.app` chez Apple (2026-10-04) et `com.apple.developer.associated-domains`
    (`applinks:www.evly.ch`) dans `App.entitlements` **et dans les droits de la signature
    manuelle** (étape 3 de l'envoi iPhone) — à partir du build 4 de la 1.0.2. `evly.ch` sans www
    redirige (308) : vérification impossible, seuls les liens www sont déclarés.
    Côté app : `NativeChrome` (`appUrlOpen` + `getLaunchUrl`) navigue vers le
    chemin du lien. Revérifier sur un téléphone : `adb shell pm verify-app-links
    --re-verify ch.evly.app`, puis `pm get-app-links ch.evly.app`.
  - Tester : simulateur iOS (`… capacitor run ios --target <id>`), émulateur
    Android `EvLY_Pixel` (Android 16, créé le 2026-10-01 ; outils
    `~/Library/Android/sdk/cmdline-tools/latest`).

## Langues (i18n, 2026-10-10)

EvLY existe en **français (langue d'origine, qui fait foi), allemand (tutoiement « du »), italien et anglais**.
Vocabulaire : Cercle = Kreis / Cerchio / Circle ; **événement** = Event (das Event) / evento / event.

**« Plan » est devenu « événement » (2026-12-01, demande de l'utilisateur : « Plan » ne parlait pas à tout le monde).** Règles pour tout
nouveau texte :
- Dans les textes affichés, **jamais « Plan »** : « événement » en minuscule dans une phrase, « Événement » en début de phrase ou de libellé
  (« un événement », « l’événement », « de l’événement », « cet événement », « nouvel événement ») ; allemand **das Event** (neutre : « ein neues
  Event », « dieses Event », pronom « es »), pluriel « Events » ; italien **l’evento / gli eventi** (« dell’evento », « nell’evento ») ; anglais
  « an event ». **« Planning » (la fonction) ne change pas**, ni « plan de salle », « plan du site », « Plan des Geländes » (sens ordinaire).
- Menu « Créer » : **« Événement simple »** (de « Einfaches Event », it « Evento semplice », en « Simple event » ; avant « Plan standard ») et
  **« Partir d’un modèle »** (de « Mit einer Vorlage starten », it « Partire da un modello », en « Start from a template » ; avant « Plan
  spécifique ») ; « Plan mystère » → « Événement mystère », « Plan surprise » → « Événement surprise », « Tous mes plans » → « Tous mes
  événements ».
- **Seul le texte affiché a changé** : code, routes, modèles Prisma, clés de traduction (`plan.…`), paramètres `{{plan}}` / `{plan}` et onglets
  gardent `plan` / `Plan` (comme `circle` pour Cercle). Dans ce fichier, « Plan » désigne toujours cet objet.
- Fait partout : dictionnaires des 4 langues, guide, conditions, confidentialité, aide de l’assemblée, pages publiques (suppression du compte,
  sécurité des enfants), panneau admin, page d’accueil, fiche Découvrir (`decouvrir-i18n.mjs`), démo (`seed.js`, `data.json`, `demo-i18n.py`,
  `i18n.json`), serveur (messages d’erreur et notifications — **clés françaises des tables `src/i18n/*.ts` changées en même temps que le code** —,
  emails, push, aperçus, PDF), noms des canaux de notification Android (`lib/push.ts` du client), textes d’autorisation iOS (`Info.plist` et
  `*.lproj/InfoPlist.strings`, dossier `ios/` non commité), compte de démo des vérificateurs (`demoAccount.ts`). Cercle personnel des
  nouveaux comptes : « Mes événements » (les Cercles déjà créés gardent « Mes Plans »).
- Contrôle : aucun `\bPlans?\b` / `Pläne` dans les chaînes du code ni dans le texte JSX (hors types et identifiants) ; « Planning » compté
  avant / après (39 / 39).
- Pas encore refait : brochures PDF, captures et textes des stores, vidéos. Les apps ≤ 1.0.64 affichent encore « Plan » (textes embarqués) ;
  serveur et site sont à jour dès la mise en ligne. Panneau admin et SetupPage :
français seulement. **Toute nouvelle fonction ou tout nouveau texte s'écrit dans les 4 langues.**

- **Client** : i18next + react-i18next. Dictionnaires `client/src/i18n/fr/*.ts` (un fichier par domaine, réunis
  dans `fr/index.ts`) et `de/`, `it/`, `en/` de même forme (`Dict`) : **TypeScript refuse une clé manquante**.
  `import { t } from '../i18n'` directement (la page se recharge au changement de langue) ; `<Trans>` pour le
  texte enrichi (`<b>`), pluriels `_one` / `_other` avec `count`, pas de clé numérique. Attention à une variable
  locale nommée `t` qui masquerait l'import. Langue : `localStorage` `evly_lang` → `User.locale` (synchronisé
  par AuthContext) → navigateur → français ; `setLanguage` (LanguagePicker : profil, page de connexion,
  invitation, Plan express). Dates via `intlLocale()` (fr-CH, de-CH, it-CH, en-GB), jamais `'fr-CH'` en dur.
  axios envoie `Accept-Language`. Textes longs par langue : conditions (`components/ui/terms/*.tsx`), guide
  (`components/ui/guide/*.tsx`), confidentialité (`pages/privacy/*.tsx`), pages publiques (DeleteAccountInfo,
  ChildSafety : objet `CONTENT` par langue). Les traductions des textes juridiques précisent que la version
  française fait foi. Démo : textes traduits au chargement (`public/demo/i18n.json`, généré par
  `client/scripts/demo-i18n.py` — à compléter quand `data.json` est régénéré). Fiche Découvrir :
  `public/decouvrir-de|it|en.html` **générées** par `node client/scripts/decouvrir-i18n.mjs` (à relancer après
  toute modification de `decouvrir.html` ; redirection automatique selon `evly_lang` / le navigateur, `?lang=fr`
  force le français). La brochure PDF reste en français.
- **Serveur** : `User.locale` (migration `20261012100000_user_locale`, fixée à l'inscription d'après
  `Accept-Language`, PUT `/auth/locale`). `lib/i18n.ts` : **messages d'erreur et aperçus de notifications
  écrits en français dans le code, traduits au dernier moment** par tables (`src/i18n/errors1.ts`,
  `errors2.ts`, `notifications.ts`, motifs `{0}`… dont les morceaux sont eux-mêmes traduits) — erreurs par le
  middleware `translateErrors` (langue de la requête), notifications dans `notifyUser` (langue du destinataire,
  `userLocale`, cache 10 min). **Tout nouveau message d'erreur ou aperçu de notification s'ajoute dans ces
  tables** (sinon il reste en français). Textes push fixes : `src/i18n/push.ts`. Emails et PDF (récapitulatif,
  procès-verbal) : `src/i18n/emails/{fr,de,it,en}.ts` via `mail(locale)` (`lib/emailText.ts` : `.t()` échappe
  les valeurs pour le HTML, `.s()` pour un sujet ; `notificationFooter(kind, locale)`) — destinataire
  (`user.locale`, ajouter `locale: true` aux selects), invitation externe dans la langue de l'expéditeur, PDF
  téléchargé dans celle de la requête. Listes par défaut des jeux (objets / lieux du Killer, mots piège, noms
  d'équipes) : `src/i18n/games.ts`, dans la langue du **créateur du Plan**. Aperçu des liens d'invitation :
  `src/i18n/share.ts`. Les dates insérées dans certains aperçus restent au format français.

## Structure du repo (monorepo, deux dossiers, pas de workspace tool)

```
Junto/
├── concept.md
├── package.json             # orchestration "npm run dev" via concurrently
├── railway.toml
├── client/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── pages/            # AuthPage, DashboardPage, AdminPage, JoinPage,
│   │   │                      SetupPage, VerifyEmailPage, ResetPasswordPage,
│   │   │                      ForgotPasswordPage, PendingPage, ResendVerificationPage
│   │   ├── components/
│   │   │   ├── circles/      # CircleSidebar, Create/Join/DeleteCircleModal,
│   │   │   │                  InviteModal (QR code + lien direct vers un Plan)
│   │   │   ├── plans/        # PlanList, PlanCard, PlanDetail, Create/Edit/DeletePlanModal,
│   │   │   │                  InfosTab (+ galerie photo), VotesTab (sondages
│   │   │   │                  anonymes), MembresTab (présence), DepensesTab
│   │   │   │                  (partage de frais), HistoriqueTab, AllPlansView,
│   │   │   │                  CalendarView (calendrier mensuel partagé)
│   │   │   ├── chat/          # ChatInput (mentions @pseudo), ChatMessage
│   │   │   │                  (réactions emoji, fils de réponse)
│   │   │   └── ui/           # Avatar (badge présence), Button, Input, Modal,
│   │   │                      Logo, NotificationToast, ChangePasswordModal,
│   │   │                      NotificationSettingsModal (opt-out résumé hebdo),
│   │   │                      TermsModal, EmailMigrationBanner
│   │   ├── contexts/AuthContext.tsx
│   │   ├── services/api.ts   # client axios centralisé
│   │   ├── lib/socket.ts
│   │   ├── hooks/useUnread.ts
│   │   └── types/index.ts
│   ├── capacitor.config.ts
│   └── vercel.json
├── server/
│   ├── src/
│   │   ├── index.ts          # entrypoint express + socket.io + cron (gated, voir plus haut)
│   │   ├── routes/           # auth, circles, plans (+ /expenses, /ical,
│   │   │                      /messages/:id/replies), admin, invitations, attachments
│   │   ├── middleware/       # auth.ts (requireAuth/JWT), admin.ts, rateLimit.ts
│   │   ├── socket/handlers.ts # chat, réactions, fils, présence (rooms circle:*)
│   │   ├── lib/
│   │   │   ├── prisma.ts
│   │   │   ├── mailer.ts     # client Resend mutualisé
│   │   │   ├── reminders.ts  # cron rappels Plan + résumé hebdo + suppression
│   │   │   │                  des Plans expirés (avec email résumé dépenses)
│   │   │   ├── expenses.ts   # calcul des soldes + simplification des dettes (testé)
│   │   │   └── ical.ts       # génération .ics (testé)
│   │   └── (fichiers *.test.ts à côté du code testé, ex. lib/expenses.test.ts)
│   ├── prisma/schema.prisma
│   ├── tsconfig.json         # exclut *.test.ts du build (dist/)
│   ├── vitest.config.ts      # restreint la découverte de tests à src/
│   └── railway.toml
```

## Modèle de données (Prisma — `server/prisma/schema.prisma`)

- **User** : pseudo (unique), firstName?/lastName? (2026-09-27 : prénom
  obligatoire à l'inscription par email — contrôlé par l'API, pas par la base —,
  nom facultatif, pré-remplis depuis Google ; les comptes plus anciens sans
  prénom voient `ProfileNameBanner` ; depuis le 2026-10-04, les autres membres ne voient que
  **le prénom + @pseudo** (`displayName` dans `lib/names.ts`) : le **nom de famille n'est
  plus envoyé** par l'API aux autres membres (selects des membres de Plan / Cercle,
  invitations, liste des personnes masquées) — seuls la personne (/auth/me, « Mon profil »)
  et le panneau admin (`fullName`) le voient ; le chat et les mentions restent au pseudo ; **depuis le 2026-11-11** : réglage
  `User.showLastName` (« Montrer mon nom de famille aux membres de mes Cercles », `ProfileModal`, désactivé par défaut) et, dans une
  Organisation, les responsables et la direction voient le nom de leurs membres — servi **seulement** par GET `/circles/:id/last-names`
  et `/plans/:id/last-names` (`useLastNames`, fenêtre Membres du Cercle et rubrique Membres du Plan), jamais aux invités extérieurs
  ni si la liste du Plan est réservée ; avis à l'entrée d'un Cercle d'Organisation ; politique de confidentialité du 11 novembre 2026),
  password?, email? (unique), emailVerified,
  googleId?, tokens de vérif/reset, status ("approved" par défaut), isAdmin,
  acceptedTermsVersion, weeklyDigestEnabled (défaut true), lastDigestSentAt,
  pendingEmail/pendingEmailToken/pendingEmailExpires (2026-09-29, changement
  d'email : `lib/emailChange.ts`. POST /auth/change-email exige le mot de
  passe — sauf compte Google sans mot de passe —, envoie un lien
  `/confirmer-email?token=…` (24 h) à la nouvelle adresse ; l'ancienne reste
  active jusqu'à POST /auth/confirm-email-change, qui prévient l'ancienne
  adresse. Renvoyer/annuler : POST /change-email/resend, DELETE
  /change-email. Secours admin : PUT /admin/users/:id/email (même lien,
  jamais d'attribution directe). /auth/add-email est désormais refusé pour
  un compte dont l'email est déjà vérifié — il permettait de remplacer
  l'adresse sans mot de passe),
  lastActiveAt (2026-09-29, indexé : dernière utilisation de l'app, mise à
  jour par `touchUser` — `lib/activity.ts` — dans `requireAuth` et à la
  connexion socket, **au plus 1×/h par personne** via une Map en mémoire,
  en arrière-plan ; sert au total « Membres actifs (7j) » du panneau admin,
  mentionné dans la politique de confidentialité). « Messages (7j) » lit
  un compteur quotidien anonyme (`PageVisit`, `page = 'messages'`,
  `countMessageSent`) : avant, il comptait les messages encore en base et
  baissait à chaque suppression de Plan.
- **Circle** : name (**modifiable** depuis le 2026-10-03 par le créateur et les organisateurs,
  60 caractères max, membres notifiés `circle_renamed`), code (unique), description? (affichée sous le nom en
  tête de la liste des Plans, modifiable par le créateur et les
  organisateurs dans `CircleSettingsModal` via PUT /:id/settings), color?
  (palette fixe de 8 couleurs, `CIRCLE_COLORS` côté client), creatorId
- **CircleMember** : userId+circleId (clé composite), role — `admin` (le
  créateur ; `Circle.creatorId` fait foi), `organizer` (**Organisateur**,
  nommé/retiré par le créateur seul via PUT /:id/members/:userId/role),
  `member`. Un organisateur a les mêmes droits que le créateur **sur le
  Cercle** (paramètres, couleur, admissions en mode `creator`, création
  réservée) mais ne nomme personne, ne change pas la règle de suppression,
  ne supprime pas le Cercle et n'a **aucun droit sur les Plans des autres**.
  Contrôle centralisé : `isCircleManager` (`server/src/lib/circleRoles.ts`,
  miroir client dans `client/src/lib/settings.ts`). Quand le créateur part
  (départ ou suppression de compte), `nextCircleCreator` choisit
  l'organisateur le plus ancien, sinon le membre le plus ancien.
  **Fenêtre « Membres »** (2026-10-05, `components/circles/CircleMembersSheet.tsx`) : feuille qui
  monte du bas sur téléphone (poignée à glisser, toucher à côté, bouton retour Android via
  `evly-back-plan`), fenêtre centrée sur grand écran. Membres groupés (créateur, organisateurs,
  membres), triés par prénom, présence en ligne, recherche dès 10 membres, bouton « Inviter » ;
  le créateur y nomme / retire les organisateurs. Ouverte par « N membres » sur la pastille du
  Cercle et par l'icône 👥 de l'en-tête de `PlanList` (sur grand écran, les icônes de cet en-tête
  passent sur une 2e ligne sous le nom du Cercle). Remplace l'ancienne liste dépliante.
- **CircleInvitation** (2026-10-03) : inviter un **compte EvLY existant** dans
  un Cercle par pseudo ou email exact (`InviteModal`, section « Déjà sur EvLY ? »,
  POST /circles/:id/invitations, réservé aux membres). La personne reçoit une
  notification `circle_invite` (app + push + email selon ses réglages, lien
  `/dashboard?invitations=1` qui ouvre la cloche) et accepte ou refuse dans
  `NotificationCenter` (GET /circles/invitations/mine, POST
  /invitations/:id/accept, DELETE /invitations/:id). **Mêmes règles qu'avec le
  code** : Cercle `open` → entrée directe ; `creator` → directe si l'invitation
  vient d'un gestionnaire, sinon demande d'adhésion ; `vote` → demande avec la
  voix de la personne qui invite déjà comptée (entrée directe si elle suffit
  au seuil). `notifyJoinRequest` (circles.ts) est partagé avec /join.
  Liens d'invitation : `publicOrigin()` (`lib/siteUrl.ts`) — **jamais
  `window.location.origin`**, qui vaut `https://localhost` dans les apps (le lien
  WhatsApp restait du texte).
- **Nouveau code d'accès** (2026-11-11, POST `/circles/:id/code`, `NewCodeModal`) : « Générer un nouveau code » dans le menu ⋯ du Cercle (créateur et organisateurs) et dans la vue d'ensemble d'une Organisation (administrateurs) ; code aléatoire seulement (jamais choisi), ancien code, liens et QR codes hors d'usage, ligne `code` dans `CircleChangeLog`. Cercle personnel : refusé.
- **CircleChangeLog** (2026-10-03) : historique des modifications d'un Cercle (nom,
  description, paramètres avancés ; auteur `changedById`, SetNull), écrit par PUT
  /:id/settings, lu par GET /:id/history (membres) dans `CircleSettingsModal`.
- **CircleDeleteVote** : vote collectif pour supprimer un Cercle
- **CircleJoinRequest** / **CircleJoinVote** : demande pour rejoindre un
  Cercle (créée à la place d'un accès direct) + votes des membres actuels ;
  seuil d'acceptation = ceil(nombre de membres / 2), même formule que
  CircleDeleteVote/PlanDeleteVote. Aucun refus unilatéral possible (pas
  même par le créateur) — seul le vote à la majorité fait foi, une demande
  reste en attente indéfiniment tant que le seuil n'est pas atteint.
  (Comportement par défaut — voir « Paramètres avancés » ci-dessous.)
  Affichage (2026-09-29) : `components/circles/JoinRequestList.tsx`
  (vote, ou accepter/refuser selon `admissionMode`) sert à la fois dans la
  pastille du Cercle (bouton ambre avec le nombre de demandes) et dans un
  bloc ambre en tête de `PlanList`, au-dessus des sondages, affiché
  seulement s'il y a des demandes.
  **Refus** (2026-11-11) : la personne reçoit un email « Ta demande pour « … » n'a pas été acceptée » (`joinRefused`, toujours envoyé si
  l'email est vérifié, sans dire qui a refusé ; pas de notification dans l'app, elle n'est pas membre).
  Depuis le 2026-10-20 : boutons écrits et écartés (« Refuser » à gauche, « Accepter » vert à droite ;
  « Approuver » / « Approuvé » en mode vote) ; « Refuser » demande une confirmation, avec « Annuler » à sa place.
- **Fenêtres « Créer un Plan » / « Modifier le Plan »** (refaites le 2026-10-13, `components/plans/PlanFormParts.tsx`) :
  l'essentiel en haut (titre, **date et heure de début** et **de fin** — deux champs distincts, **obligatoires**, la fin se
  remplit seule à début + 3 h tant qu'on ne l'a pas touchée, `DEFAULT_DURATION_MS` ; le début propose la date et l'heure
  actuelles au toucher —, **lieu obligatoire**, description ; contrôlé aussi par POST /circles/:id/plans, `missingPlanBasics`),
  puis **« Plus d'options »** : une
  ligne repliée par sujet (`OptionRow`) avec le réglage actuel en gris, en corail s'il sort de l'ordinaire — Répétition,
  Participants (limite, Plan surprise), Infos importantes (création seulement), Fonctions (`FeaturesField`), Règles (dates et
  lieu, infos importantes, suppression). Participant non créateur : dates et lieu seulement.
- **Paramètres avancés** (2026-09-27, pour associations/entreprises) —
  constantes et validation dans `server/src/lib/settings.ts`, libellés
  côté client dans `client/src/lib/settings.ts`, champs UI dans
  `components/ui/AdvancedSettings.tsx`. Modifiables par le **créateur
  seul**, visibles par tous (icône réglages : `CircleSettingsModal`,
  `PlanSettingsModal`).
  - `Circle.admissionMode` : `vote` (majorité ; défaut en base) / `creator` (**défaut à la création depuis le 2026-10-22**) (le
    créateur accepte via la route de vote, et peut **refuser** via DELETE
    /:id/join-requests/:requestId — refus interdit en mode vote) / `open`
    (/join ajoute directement le membre, réponse `{pending:false, circle}`).
    Passer en `open` accepte toutes les demandes en attente.
  - `Circle.planCreationMode` / `Circle.pollCreationMode` (séparés depuis
    le 2026-09-28) : `all` (défaut) ou `creator` (créateur + organisateurs)
    — `canCreatePlans` / `canCreatePolls` dans `circles.ts`. La migration a
    recopié `creator` dans `pollCreationMode` pour les Cercles qui
    réservaient déjà les Plans (avant, un seul réglage couvrait les deux).
    Conversion d'un sondage en Plan : son créateur s'il peut créer des
    Plans, ou **n'importe quel gestionnaire du Cercle** (créateur ou
    organisateur), pour débloquer un sondage lancé par un membre quand les
    Plans sont réservés. Voter reste ouvert à tous.
  - `Circle.deletionMode` / `Plan.deletionMode` : `vote` (défaut en base) ou
    `creator` (**défaut à la création d'un Cercle comme d'un Plan depuis le 2026-10-22**, `createPlanInCircle` compris) (vote-delete supprime immédiatement si c'est le créateur, 403
    sinon ; passer en `creator` efface les votes en cours).
  - **Groupes de fonctions** (2026-11-06, demande de l'utilisateur, `FEATURE_GROUPS`) : 💬 Échanger (chat, sondages, photos) et 🎒 Pratique
    (trajets, dépenses) toujours ouverts ; 🛠️ **Préparer en équipe** (idées, tâches, déroulé, planning, fournisseurs ; bouton « Tout activer »,
    `kit`), 📣 **Association et public** (assemblée + Mode annonce), 🎁 Fêter et offrir, 🎲 Jouer repliés tant que rien n'y est coché ; replié,
    un groupe affiche les noms cochés. L'ancien groupe « Organiser » n'existe plus. `fieldset` en `min-w-0` (sinon la liste des noms cochés élargissait la fenêtre : barre horizontale).
  - **Liste des fonctions** (`FeaturesField`, refaite le 2026-10-09) : rangée par catégorie selon
    `FEATURE_GROUPS` (`client/src/lib/settings.ts`) — Échanger (chat, sondages, photos), Organiser (trajets,
    dépenses, bénévoles), Fêter et offrir (cagnotte, Père Noël secret) et Jouer (Killer, mot piège, équipes),
    ces deux dernières **repliées** tant qu'aucune de leurs fonctions n'est cochée ; une ligne d'explication
    sous chaque fonction. **Toute nouvelle fonction s'ajoute dans `FEATURE_GROUPS`.**
  - `Plan.disabledFeatures` (String[]) : `chat`, `trajets`, `votes`,
    `depenses`, `fichiers`. Infos et Membres toujours actifs. Masquer ne
    supprime aucune donnée ; le serveur bloque les **écritures** (socket
    send-message, rides via `getMembership`, polls, expenses,
    reimbursements, upload), les lectures restent possibles.
  - `Plan.editMode` : `creator` (défaut) ou `all` — en `all`, tout membre
    du Plan **hors invité externe** peut modifier via PUT /plans/:id les
    **dates et le lieu uniquement** ; le serveur ignore les autres champs
    (titre, description, limite, exclusions, paramètres) venant d'un
    non-créateur. Le lieu est modifiable depuis le 2026-09-27 (il ne
    l'était par personne avant). `PlanChangeLog.changedById` (SetNull à la
    suppression du compte) trace l'auteur de chaque modification.
  - `Plan.importantInfoMode` (2026-10-04) : `creator` (défaut, créateur du Plan seul) ou
    `all` (tous les membres du Plan) — qui peut modifier **`Plan.importantInfo`**
    (« Informations importantes », **5 000 caractères visibles** depuis le 2026-10-20, `parseImportantInfo` dans
    `lib/settings.ts`). **Indépendant d'`editMode`** (dates et lieu). Saisie possible à la
    création (`CreatePlanModal`), puis modification directe dans l'onglet Infos
    (`ImportantInfoCard`, encadré ambre juste après la description) via PUT
    `/plans/:id/important-info` : historique (`PlanChangeLog`, champ `importantInfo`),
    notification `plan_activity` `important_info_updated`, pastille Infos. Reprise dans
    l'email de rappel de la veille (texte échappé).
  - **Mise en forme de la description et des informations importantes** (2026-10-20, `server/src/lib/richText.ts` testé, miroir
    `client/src/lib/richText.tsx`) : le texte reste du texte, avec des repères posés par la barre de `RichTextArea` (boutons
    Gras / Italique / Souligné / Liste à puces / Liste numérotée) — `**gras**`, `_italique_` (« _ » non collé à une lettre : les pseudos
    comme @nadia_f ne bougent pas), `++souligné++` (depuis le 2026-10-21 ; « C++ » suivi d'une espace reste du texte), lignes `- …` et `1. …`. **Limites en caractères visibles** (repères non comptés,
    `visibleLength`, texte brut plafonné à 2×) : **description 500** (`DESCRIPTION_MAX`, vérifiée à la création et seulement si
    elle change au PUT : une ancienne description plus longue reste), **informations importantes 5 000**. Affichage `RichText`
    (Infos, encadré ambre, fiche d'un non-membre, page d'invitation) ; e-mail de rappel `richTextToHtml` ; récapitulatif PDF gras
    et listes (italique droit, pas de police italique d'Inter) ; **texte sans repères** (`stripFormatting`) sur les cartes, « En
    bref », le résumé copié, l'agenda (.ics et écran natif). Les apps ≤ 1.0.22 affichent les repères tels quels. **Saisie** (2026-10-27, `RichTextArea`) : le champ grandit avec le texte (au moins `rows` lignes, au plus les deux tiers de l'écran, puis défile ; barre collée en haut) et le bouton ⤢ « Agrandir » ouvre le même éditeur en plein écran (`FullscreenEditor`, portail sur `body`, « Terminé », Échap ou retour Android).
- **CirclePoll** / **CirclePollOption** / **CirclePollVote** : sondage pour
  caler une date *avant* de créer un Plan (contrairement à Poll qui
  appartient à un Plan déjà créé). Vote **multiple** — chaque membre coche
  toutes les dates qui lui conviennent, pas de choix exclusif comme pour
  Poll. Depuis le 2026-09-28, un sondage converti en Plan est **supprimé**
  (son chat est recopié dans le Plan avant) ; `resolvedAt`/`createdPlanId`
  ne servent plus qu'aux anciens sondages convertis, purgés par le job.
  **Échéance** (`lib/pollExpiry.ts`, calculée, renvoyée en `expiresAt`) :
  lendemain de la dernière date proposée, 30 jours max après la création.
  Un sondage expiré est traité comme inexistant (404 via `getVisiblePoll`,
  absent de la liste) puis supprimé par le job horaire `deleteExpiredPolls`
  (`lib/pollCleanup.ts`, gated comme les autres crons). La veille de
  l'échéance, `sendPollReminders` envoie un rappel au créateur
  (`CirclePoll.reminderSentAt` anti-doublon, lien
  `/dashboard?circleId=…&pollId=…`). Une date passée ne se vote plus et
  ne peut plus être convertie (serveur + UI). `createPlanInCircle()`/`notifyNewPlan()`
  dans `circles.ts` sont mutualisés entre la création normale d'un Plan et
  cette conversion, pour ne pas dupliquer la notif temps réel + email.
  Depuis le 2026-09-27, le sondage s'ouvre dans le panneau de droite
  (`components/circles/PollDetail.tsx`, exclusif avec le Plan ouvert —
  `selectedPollId` dans DashboardPage) avec :
  - **CirclePollExclusion** : sondage surprise, même principe que
    PlanExclusion (`getVisiblePoll` dans `circles.ts` → 404 pour un exclu,
    absent de la liste, des notifications, des emails et du chat).
    La conversion pré-coche les mêmes exclus dans le Plan surprise.
  - **Ajouter des dates** (2026-10-12) : le créateur du sondage seul, POST /circles/polls/:pollId/options (dates passées
    refusées, doublons ignorés, 12 dates au plus), bouton « Ajouter des dates » sous les dates dans `PollDetail`. Notification
    `poll_dates_added` (app + push, pas d'email) **aux seules personnes qui ont déjà répondu** (dates cochées ou « Pas
    disponible »). L'échéance du sondage suit la nouvelle dernière date (30 jours max).
  - **CirclePollDecline** : « Pas disponible » (s’appelait « Pas intéressé(e) » avant le 2026-10-12 ; aussi en bouton sur la carte du sondage), exclusif avec les votes
    (l'un efface l'autre). Votants, pas intéressés et « pas encore
    répondu » sont visibles de tous les membres qui voient le sondage.
  - **CirclePollMessage** : chat simple (réactions depuis le 2026-10-19, sans fils), en REST
    (POST /polls/:pollId/messages) + événement `poll-message` et
    notification `poll_message` envoyés aux rooms `user:*` de l'audience
    (pas de room de sondage à rejoindre). Recopiés dans `Message` du Plan
    (dates d'origine conservées) lors de la conversion.
- **Ordre d'affichage** (refait le 2026-10-08, à la demande de l'utilisateur) : **Cercles et Plans d'un
  Cercle par dernière activité** (le plus récemment modifié en tête) ; **« Tous mes plans » par date**
  (le plus proche d'abord, en une seule liste — plus de regroupement par Cercle, le nom du Cercle est
  sur chaque carte). Activité d'un Plan = sa création ou la dernière activité d'une rubrique
  (`PlanActivity` : chat, infos, réponses, trajets, votes, dépenses, bénévoles — `planLastActivity`).
  Activité d'un Cercle = la plus récente parmi : l'arrivée de la personne dans le Cercle
  (`CircleMember.joinedAt`), ses Plans visibles, ses sondages de dates (création, messages). GET
  /circles et GET /circles/:id/plans renvoient `lastActivityAt` et sont déjà triés ; GET /plans reste
  par date (`comparePlans`). Règles dans `server/src/lib/planOrder.ts` (testées) et leur miroir
  `client/src/lib/order.ts` (`sortCirclesByActivity`, `sortPlansByActivity` dans DashboardPage ; sans
  `lastActivityAt`, juste créé, en tête). Un message dans un chat émet `circle-updated` vers le Cercle
  **au plus une fois par minute et par Plan** (`chatListRefresh` dans `socket/handlers.ts`) pour que
  les listes se réordonnent. Démo : `touchActivity` dans `lib/demo.ts`. Les jeux (Père Noël, Killer,
  équipes, cagnotte) ne comptent pas comme activité (pas de section).
  **Tri au choix** (2026-10-15, `lib/planSort.ts`, `PlanSortToggle`) : boutons « Activité » / « Date » en tête de la liste
  d'un Cercle (défaut Activité) et de « Tous mes plans » (défaut Date) ; choix **mémorisé sur l'appareil** (`localStorage`
  `evly_plan_sort`, le même pour les deux listes). GET /plans renvoie aussi `lastActivityAt` pour le tri par activité.
- **Plan** : title, description, eventDate?, endDate (obligatoire, auto-
  archivage), location?, maxParticipants? (limite optionnelle ; depuis le 2026-10-09 **une place = « Je suis
  in » ou « Peut-être »**, un « Je passe » libère la sienne — `occupiedCount` / `hasFreeSpot` dans
  `lib/waitlist.ts`, miroir client `lib/places.ts`), deletionMode, disabledFeatures (voir Paramètres
  avancés), reminderSentAt? (anti-doublon rappel email), archived,
  circleId, creatorId
- **Liste d'attente** (2026-10-09, `lib/waitlist.ts`, table **PlanWaitlist** planId+userId+createdAt,
  migration `20261009120000_plan_waitlist`) : Plan complet → les membres du Cercle s'inscrivent en attente
  (POST/DELETE `/plans/:id/waitlist`, réponse `position`). `promoteFromWaitlist(io, planId)` remplit les places
  libres dans l'ordre (« Je suis in », `markAllSeen`, notification `waitlist` « Une place s'est libérée, tu es
  dedans ! » app + push + email, exemptée du mode silencieux, `notifyMembershipChange`). **À appeler après tout
  ce qui libère une place** : « Je passe » (PUT rsvp), PUT /plans/:id (limite augmentée, exclusions), départ du
  Cercle, réponse sans compte retirée ou passée à « Je passe ». `hasFreeSpot` : place libre **et personne
  d'autre en attente avant** (rejoindre, revenir de « Je passe », lien invité, réponse sans compte, poste de
  bénévole) ; sinon 409 `{ full: true }`. Invités externes et réponses sans compte : pas de liste d'attente
  (« complet »). Client : encadré ambre dans `PlanDetail` (non-membre ou « Je passe » sur un Plan complet),
  « En attente n°X » sur `PlanCard`, section « Liste d'attente » dans `MembresTab`. Démo : Salsa débutants (Alex n°3) et course des 10 km (`setWaitlist`).
- **Plans récurrents** (2026-10-05, `lib/recurrence.ts`, testé) : `Plan.recurrence` = `weekly` /
  `biweekly` / `monthly` (null = ne se répète pas), `recurrenceUntil?` (« Jusqu'au », facultatif),
  `seriesId` (id du premier Plan de la série), `nextOccurrenceId` (id du suivant, `pending` pendant
  sa création, `ended` quand la série s'arrête). Choisi par le créateur (`RecurrenceField` dans
  Create/EditPlanModal), date de l'événement obligatoire. Le job `spawnRecurringPlans`
  (toutes les 5 minutes depuis le 2026-10-12, et dans le job horaire avant `deleteExpiredPlans`, gated comme les autres crons) crée le Plan suivant **dès que la date
  du Plan est passée** : mêmes titre, description, lieu, durée, réglages, exclusions et « qui
  apporte quoi » (sans « Je prends ça »), **réponses remises à zéro** (seul le créateur y est), **sondages, matchs (propositions et photos, échéance
  décalée) et roues recopiés sans les votes** (`copyVotes`, `lib/recurrenceCopy.ts`, depuis le 2026-10-12), exclusions du
  Plan surprise limitées aux personnes encore dans le Cercle (`stillInCircle` ; avant, le départ d'une personne exclue arrêtait
  la série),
  notification « Nouveau Plan » comme une création normale (`createPlanInCircle`). Heure gardée à
  l'heure suisse (changements d'heure), mensuel le même jour (31 → dernier jour du mois), dates déjà
  passées sautées. Réservation atomique (`updateMany` sur `nextOccurrenceId: null`) : jamais deux
  suivants. La série s'arrête après « Jusqu'au » ou si le créateur a quitté le Cercle
  (`recurrence` remis à null). Menu du Plan (créateur) : « Annuler cette fois » (POST
  /plans/:id/skip : crée le suivant puis supprime celui-ci) et « Arrêter la répétition » (PUT
  /plans/:id/recurrence `{recurrence: null}`). Étiquette « 🔁 Chaque lundi » (`recurrenceLabel`,
  `client/src/lib/recurrence.ts`) dans la fiche, icône sur la carte. Démo : cours de salsa, de bachata et entraînement de boxe (étiquette seulement ; « Annuler cette fois » / « Arrêter » renvoient le 403 de la démo).
- **Planning des bénévoles** — **nommé « Planning » dans l'app depuis le 2026-10-11** (de « Einsatzplan », it « Turni », en « Schedule » ; le mot « bénévoles » ne reste que dans la ligne d'explication de la fonction ; clé interne `benevoles` inchangée ; une ligne à **0 personne** = simple ligne de programme, affichée sans inscription ni compteur, hors du résumé « Il manque… », horaire seul dans le PDF) (2026-10-05, `lib/volunteers.ts` testé, `routes/volunteers.ts` monté
  dans le routeur des Plans, onglet `VolunteersTab.tsx`) : fonction **à activer** — nouvelle liste
  `Plan.enabledFeatures` (`OPTIONAL_FEATURES` = `benevoles`, vide par défaut, y compris sur les
  anciens Plans ; case « Bénévoles (planning) » dans `FeaturesField`), l'inverse de
  `disabledFeatures`. **VolunteerShift** (poste : nom, nombre de personnes, horaire facultatif,
  remarque) créé / modifié / supprimé par le **créateur du Plan et les gestionnaires du Cercle**
  (`canManageShifts`) ; **VolunteerSignup** (planId dupliqué). S'inscrire (POST
  /plans/shifts/:id/signup) **vaut « Je suis in »** (rejoint le Plan si besoin, limite de
  participants respectée) ; « Absent(e) », exclusion et départ du Cercle retirent des postes. Le
  créateur du Plan est prévenu des inscriptions / désinscriptions (`plan_activity` ciblée), un
  gestionnaire peut retirer quelqu'un (la personne est prévenue), supprimer un poste prévient ses
  inscrits. Résumé « Il manque X personnes », filtre « Mes postes », avertissement de chevauchement
  (`shiftsOverlap`, miroir client). Section `benevoles` des pastilles « nouveau ». Rappel de la
  veille : « Tes postes de bénévole » dans l'email. **Rappel une heure avant la prise de poste** (2026-10-08,
  `sendShiftReminders`, toutes les 5 min, gated comme les crons) : notification `shift_reminder` (app + push,
  passe même en mode silencieux) à chaque inscrit, sauf inscription du dernier quart d'heure ;
  `VolunteerShift.reminderSentAt` anti-doublon, remis à zéro si l'horaire change ; texte avec le vrai délai
  (`shiftReminderText`). Plans récurrents : postes recopiés décalés, sans
  inscrits (`copyShifts`). Pas dans la démo.
  **Commentaires et « Tâche terminée »** (2026-10-19, migration `20261022100000_shift_comments`) : table
  **VolunteerShiftComment** (texte **chiffré** comme les messages, 500 caractères, `parseShiftComment`) ;
  `VolunteerShift.doneAt` / `doneById` (relation `ShiftDoneBy`, SetNull). **Inscrits du poste et gestionnaires**
  seulement (`canWorkOnShift`) : POST `/plans/shifts/:id/comments`, POST `/plans/shifts/:id/done {done}` (rouvrir avec
  `false`) ; suppression d'un commentaire par son auteur ou un gestionnaire (DELETE `/plans/shifts/comments/:id`,
  résolveur dans `realtime.ts`). Tout le monde qui voit le Plan lit les commentaires (GET /:id/shifts). Notification
  `shift` (app + push, → `?tab=benevoles`, **sans le texte**) : commentaire → la personne qui a créé le poste
  (`createdById`, sinon créateur du Plan) et les autres inscrits (`shiftCommentRecipients`) ; terminé → la personne qui
  a créé le poste. Poste terminé : plus d'inscription (409), hors du résumé « Il manque… », carte verte, « Terminé »
  dans le récapitulatif PDF (pas les commentaires). Fiche du guide mise à jour.
  **« Ajouter à mon agenda »** d'un poste (2026-10-23, icône 📅 sur chaque poste, pour tout le monde) : `addShiftToCalendar`
  (`client/src/lib/calendar.ts`) — dans les apps, écran natif « Nouvel événement » pré-rempli comme pour un Plan ; sur le site, .ics
  par GET `/plans/shifts/:id/ical` (`routes/volunteers.ts`). Horaire du poste, sinon celui du Plan (`shiftEventTimes` de `lib/ical.ts`,
  fin absente = 2 h), titre « poste – Plan », lieu du Plan, lien `?planId=…&tab=benevoles`.
  **Boutons d'un poste** (2026-11-04, trop proches sur téléphone) : Agenda, Modifier et Supprimer en boutons de 36 px espacés, corbeille
  rouge séparée par un trait, sur leur propre ligne en bas de la carte (dans la ligne pour une ligne de programme) ; suppression confirmée.
- **Tâches** (2026-10-27, `lib/tasks.ts` testé, `routes/tasks.ts` monté dans le routeur des Plans, `components/plans/TasksTab.tsx`,
  dictionnaire `i18n/<langue>/tasks.ts`, migration `20261104100000_plan_tasks`) : fonction **à activer** (`taches`, catégorie Organiser,
  avant le Planning), pensée pour un Plan réservé à une équipe d'organisation (fête d'entreprise…) ; le type « Organisation » des Plans
  spécifiques l'active avec le Planning et s'ouvre dessus. Tables **PlanTaskGroup** (lot), **PlanTask** (`dueDate` « AAAA-MM-JJ »,
  `status` `todo|doing|done`, `doneBy`, `reminderSentAt`), **PlanTaskAssignee** (responsables : participants du Plan avec un compte, sauf
  « Je passe »), **PlanTaskDependency** (`taskId` attend `dependsOnId` ; boucles refusées, `createsCycle`), **PlanTaskComment** (chiffré).
  **Tout le monde qui voit le Plan** ajoute, modifie, confie et fait avancer les tâches et les lots ; supprimer : la personne qui l'a créé,
  le créateur du Plan ou un gestionnaire du Cercle. « Bloquée » se calcule (`taskState`, miroir client). Vues « Par lot » (lots **repliés à l'ouverture** depuis le 2026-10-29, `openGroups` ; dépliés avec « Mes tâches » /
  « En retard », quand on y ajoute une tâche ou qu'une de ses tâches est ouverte) / « Par état »
  (mémorisée, `evly_tasks_view`), **carte d'une tâche** (2026-11-03, demande de l'utilisateur) : plus de rond à cocher (peu clair) mais un
  **numéro** (ordre de création, `numbers` de `TasksTab`, repris dans « Attend » / « Débloque »), vert quand elle est terminée, et une **flèche**
  à droite : toute la ligne déplie la tâche (Commencer, Terminer, commentaires…), un lot se replie même si une de ses tâches est ouverte (elle se referme), et
  avec « Mes tâches » / « En retard » aussi (`foldedFiltered`) ; un lien « Attend » déplie le lot de la tâche visée, filtres « Mes tâches » / « En retard », « Commencer avec des lots types » (liste `tasks.starterList`).
  Notifications (app + push, jamais d'email) : tâche confiée, commentaire, tâche terminée (à la personne qui l'a créée), **« Tu peux
  commencer »** aux responsables des tâches pas encore commencées que la tâche terminée débloque (`newlyUnblocked`), rappel **2 jours avant
  l'échéance** dès 9 h (`sendTaskReminders`, horaire, gated). **Envoyées en `plan_activity` avec `tab: 'taches'`** (`notifyTask`) : les apps
  installées ne connaissent pas de nouveau type ; `AppNotification.tab` ouvre la rubrique (push : `&tab=`, client : DashboardPage), et
  `NotificationToast` ignore désormais les types inconnus. Pastille « nouveau » : section `taches`. « Je passe », exclusion, départ du
  Cercle : retiré des responsables (`removeFromPlanGames` / `removeFromGamesInCircle`). Dans la démo depuis le 2026-10-29 (« Fête de fin d'année », lecture seule) ;
  dans le récapitulatif PDF depuis le 2026-10-29 ; dans « En bref » (2026-10-29, `myTasks` de `lib/planSummary.ts`) : « Tu as N tâches à faire (dont X en
  retard) » et la plus urgente, pour les tâches confiées à la personne. Fiche « Tâches » du guide.
  **Documents des Tâches** (2026-11-21, demande de l'utilisateur : une rubrique commune, pas un fichier par tâche ; `lib/taskDocs.ts` testé,
  `components/plans/TaskDocuments.tsx`, migration `20261207100000_task_documents`) : bloc « 📎 Documents » en bas de la rubrique Tâches. Ce sont
  des pièces jointes du Plan avec **`Attachment.section = 'taches'`** et `taskGroupId` (lot, SetNull) : **masquées de l'onglet Infos, du ZIP des
  photos et d'« En bref »** (`section: null` dans ces requêtes — à reprendre pour toute nouvelle liste de fichiers). Envoi POST
  `/attachments/plans/:id?via=taches[&groupId=]` : tout le monde qui voit le Plan (comme les tâches), fonction `taches` active, indépendant de
  « Photos et fichiers » et de `filesMode` ; formats PDF, Word, Excel, PowerPoint, LibreOffice, RTF, texte, CSV, photos (`taskDocType`, extension
  prise en compte si le type est vague ; HTML, SVG, exécutables refusés), **20 Mo par document** (10 Mo pour les autres fichiers), 100 documents
  par Plan. GET `/plans/:id/tasks` renvoie `documents` ; PUT `/plans/task-docs/:id {groupId}` range dans un lot ; suppression par DELETE
  `/attachments/:id` (auteur, créateur du Plan, organisateurs du Cercle). ZIP : GET `/attachments/plans/:id/task-docs/download` (un dossier par
  lot ; jeton `purpose: 'task-docs'` pour les apps). Notification `plan_activity` « 📎 @x a ajouté le document … » (`tab: 'taches'`). Noms des
  documents dans le récapitulatif PDF. Supprimés avec le Plan (24 h après la fin), comme le dit la notification de 4 h avant. Pas dans la démo.
  **Limite des pièces jointes par Plan : 200 Mo** depuis le 2026-11-21 (avant 100 Mo). Prochaines étapes prévues : « Déroulé » de la soirée,
  « Idées » (brainstorming projeté), lien vers le Plan d'annonce, budget par lot, bilan et « Refaire l'an prochain ».
- **Déroulé** (2026-10-27, `lib/program.ts` testé, `routes/program.ts` monté dans le routeur des Plans, `lib/programPdf.ts`,
  `components/plans/ProgramTab.tsx`, dictionnaire `i18n/<langue>/program.ts`, migration `20261105100000_plan_program`) : fonction **à
  activer** (`deroule`, Organiser, après les Tâches ; activée aussi par le type « Organisation ») — le programme de la soirée, pour l'équipe
  (l'annonce aux invités est un autre Plan). Tables **PlanProgramItem** (`position`, `durationMin`, `fixedStart?`, lieu, `tech` = matériel et
  technique, `note`, `remindedStart`) et **PlanProgramAssignee**. **Heures calculées** (`scheduleItems`) : un moment commence à la fin du
  précédent, le premier au début du Plan, sauf heure fixe ; GET renvoie `start` / `end`. Tout le monde qui voit le Plan ajoute (à la fin ou
  « après » un moment), modifie, réordonne (↑ ↓, `moveItem`) et décale ; supprimer : la personne qui l'a créé, le créateur du Plan ou un
  gestionnaire du Cercle. **« +15 min »** (`delayChanges`) : `extend` prolonge le moment en cours, `shift` le fait commencer plus tard (allonge le
  précédent ou avance son heure fixe) — la suite se décale, pas les heures fixes. Le soir même : bandeau « En ce moment / Ensuite » (rechargé
  toutes les 30 s), moments passés grisés ; postes du Planning qui chevauchent un moment affichés dessus. **« Créer un poste »** (2026-10-29, sur un moment déplié, si le Planning est actif et
  pour qui gère les postes) : `ShiftForm` exporté de `VolunteersTab`, pré-rempli (nom, horaire calculé, une place par responsable, lieu
  et matériel en remarque), « Poste créé » quand un poste du même nom commence à la même heure ; les responsables ne sont pas inscrits. Rappel aux responsables **10 minutes
  avant** (`sendProgramReminders`, toutes les 5 min, gated ; renvoyé si l'heure du moment change), en `plan_activity` avec `tab: 'deroule'`.
  **Ordre des onglets d'organisation** (2026-11-03, demande de l'utilisateur) : Idées, puis Tâches, puis Jour J (ou Déroulé / Planning seuls),
  même ordre dans la liste des fonctions (`FEATURE_GROUPS` › Organiser).
  **Onglet « Jour J »** (de « Tag X », it « Giorno X », en « On the day ») (2026-11-03, `DayPlanTab`, demande de l'utilisateur : trop d'onglets) : quand un Plan a le Déroulé
  **et** le Planning, un seul onglet (clé `deroule`, libellé `plan.detail.tabs.dayPlan`) les réunit, Déroulé puis Planning, chacun repliable et
  **replié à l'ouverture** (`ProgramTab` / `VolunteersTab` en `embedded`) ; une rubrique ouverte est marquée vue (`markSectionSeen`), la pastille
  de l'onglet compte les deux ; un lien vers `benevoles` ou `deroule` (notification, « En bref ») ouvre la rubrique demandée une fois
  (`resolveTab`, `dayFocus`). Un Plan avec une seule des deux fonctions garde son onglet habituel.
  **« Grand écran »** (même date, `components/ui/FullscreenFrame.tsx`) : bouton en tête des **Tâches**, du **Jour J** et, depuis le 2026-11-11, des **Fournisseurs** ; le cadre ne fait que
  changer de classes (`contents` ↔ `fixed inset-0 z-[70]`), le contenu n'est pas recréé (filtres, rubriques ouvertes gardés) ; « Fermer le grand
  écran », Échap ou retour Android (`useBackClose`) ; plein écran du navigateur sur ordinateur seulement. Nommé « Grand écran » pour ne pas
  le confondre avec « Plein écran (masquer les listes) » de l'en-tête du Plan.
  **Heure précise, en séquence ou en parallèle** (2026-12-02, demande de l'utilisateur, migration `20261214100000_program_parallel`) : la fenêtre
  d'un moment demande « Quand ? » — **À la suite** (fin du moment précédent) ou **À une heure précise** —, puis « Et les moments suivants ? » :
  **En séquence** (la suite vient après lui) ou **En parallèle** (`PlanProgramItem.parallel`, seulement avec une heure : `scheduleItems` ne fait
  pas avancer l'heure de la suite, « +15 min » allonge le dernier moment **en séquence** ; **affiché à côté du moment en séquence qui le précède**
  — `groups` / `cardFor` de `ProgramTab`, côte à côte sur grand écran, décalé avec un trait bleu sur téléphone, en-tête « En même temps · 18:00 – 18:30 »). **Un moment à heure
  précise se range tout seul d'après son heure** (`indexForStart` : avant le premier moment qui commence plus tard, à heure égale après), à la
  création et quand son heure change (PUT) ; avant, il allait à la fin. Les apps ≤ 1.0.66 n'envoient pas `parallel` (en séquence) mais profitent
  du rangement. Fiche « Déroulé » du guide.
  **Responsables prévenus comme au Planning** (2026-12-03, demande de l'utilisateur : le Déroulé sert aussi à placer les gens à des postes ;
  `notifyProgramChanges`, `hourReminderText` de `lib/program.ts`, migration `20261215100000_program_hour_reminder`) : notification `plan_activity`
  (`tab: 'deroule'`, jamais à l'auteur) **quand on confie un moment** (création ou modification : « 📋 @x t'a confié « … » (18h00 – 18h30) ») et,
  pour les autres responsables du moment modifié ou décalé par « +15 min » (mode `shift`), **nouvel horaire ou nouveau lieu** — rien pour les
  moments décalés par contrecoup. **Rappel une heure avant** en plus de celui de 10 minutes (`PlanProgramAssignee.hourRemindedStart`, par
  personne) : un seul message avec ses moments des 3 heures suivantes (« ⏰ Tes prochains moments : … »). **« En bref »** : `moments` de GET
  `/plans/:id/summary` (« Ton moment au déroulé » ou « Tu as N moments », le prochain). Dans le Déroulé : filtre **« Mes moments »** (liste
  simple) et **« Ajouter à mon agenda »** (`addProgramToCalendar`, GET `/plans/program/:itemId/ical`). On ne s'inscrit pas à un moment : on le
  confie. Les apps ≤ 1.0.66 reçoivent les notifications mais n'ont ni la ligne d'« En bref », ni le filtre, ni l'agenda.
  **Programme des invités ou préparation** (2026-12-03, demande de l'utilisateur : distinguer les coulisses ; `PlanProgramItem.audience` =
  `guests` (défaut) | `team`, même migration) : « Pour qui ? » dans la fenêtre d'un moment (un nouveau moment reprend le dernier choix,
  `evly_program_audience`) ; absent du corps (apps ≤ 1.0.66) = inchangé. Frise : préparation sur carte grise avec pastille « Préparation »,
  invités en blanc avec pastille corail, pastilles affichées seulement si le déroulé a des moments de préparation ; filtres Tout / Mes moments /
  Programme des invités / Préparation. « Copier le programme » ne copie que le programme des invités. **PDF** (feuille de route et
  récapitulatif) : étiquette INVITÉS / PRÉPARATION (si besoin), et **les moments en parallèle sont décalés avec un trait bleu et « EN MÊME
  TEMPS »**, collés au moment qu'ils accompagnent (avant, ils apparaissaient en séquence).
  « Copier le programme » (heures et titres, pour le Plan d'annonce) ; **feuille de route PDF** (GET `/plans/:id/program/pdf`, tout le monde
  qui voit le Plan, textes `programPdf` de `i18n/emails`). « Commencer avec un déroulé type » (`program.starterList`). Pas dans la démo. Fiche
  « Déroulé » du guide.
- **Idées** (2026-10-27, `lib/ideas.ts` testé, `routes/ideas.ts` monté dans le routeur des Plans, `components/plans/IdeasTab.tsx`,
  dictionnaire `i18n/<langue>/ideas.ts`, migration `20261106100000_plan_ideas`) : fonction **à activer** (`idees`, Organiser, après le
  Déroulé ; activée aussi par le type « Organisation ») — brainstorming **en séance, l'app projetée sur un seul écran**, une personne au
  clavier, sans interaction sur les téléphones (qui suivent en direct par `plan-updated`). Tables **IdeaColumn** (thème, `position`) et
  **Idea** (`columnId?` SetNull = « sans thème », `status` `new|kept|dropped|explore`, `votes` = votes à main levée notés avec + / −,
  `color` parmi 5, `taskId` = tâche créée, sans relation). Tout le monde qui voit le Plan modifie le tableau ; **aucune notification**.
  **« Projeter en plein écran »** (`Projection` : API plein écran du navigateur, Échap → `closeTopOverlay`, `useBackClose`) : colonnes en
  grand, saisie en bas (choisir le thème, taper, Entrée ; depuis le 2026-11-03, la colonne du thème choisi est encadrée en corail, « Les idées
  s'ajoutent ici », et défile à l'écran ; l'idée ajoutée défile dans sa colonne et s'entoure 2 s — `colRefs`, `data-idea`, la page derrière la
  projection ayant les mêmes idées), glisser une idée vers un autre thème (drag & drop HTML5), **minuteur** 5 / 10 /
  15 min (côté client seulement). Toucher une idée : +1 / −1, ⭐ Retenue / ❓ À creuser / ✖ Écartée (re-toucher = « nouvelle »), couleur,
  modifier (double-clic), **fusionner** (`mergeIdeas` : textes réunis, votes additionnés, statut le plus avancé), **transformer en tâche**, **plusieurs fois** depuis le 2026-11-11 (`Idea.taskIds`, migration `20261122100000_idea_task_ids` ; `taskId` = la première pour les anciennes apps ; tâches supprimées retirées du compte à la lecture ; « Créer une autre tâche », badge « N tâches créées »)
  (si `taches` actif : même formulaire que les Tâches, `TaskForm` exporté de `TasksTab` — lot ou « + Nouveau lot… », responsables,
  échéance, dépendances, remarque —, POST `/plans/:id/tasks` puis PUT `/plans/ideas/:id {taskId}`, l'idée passe retenue). **Affichage immédiat** (2026-11-11, audit de performance : une idée coûtait 9 requêtes chez l'auteur et ~7 par téléphone) :
  ajout, vote, statut, couleur, texte, thème et suppression s'affichent tout de suite (`run(action, optimistic, settle)` d'`IdeasTab`, id
  provisoire `tmp-…` remplacé par le vrai, tout rechargé en cas d'erreur) ; la rubrique se recharge seule sur `plan-updated` (qui porte
  désormais `section`), plus à chaque rechargement de la fiche ; pour `section = 'idees'`, DashboardPage ne recharge la fiche du Plan qu'au
  plus toutes les 20 s et le serveur n'émet `circle-updated` qu'une fois par minute et par Plan (`LIST_THROTTLED_SECTIONS` de
  `lib/realtime.ts`). Résultat : 2 requêtes chez l'auteur, 1 par téléphone. À étendre aux autres rubriques si besoin. Tri ordre d'arrivée / votes,
  filtre « Retenues », « Commencer avec des thèmes types » (`ideas.starterList`), **« Copier le compte rendu »** (texte par thème : retenues,
  à creuser, autres). Pas dans la démo. Fiche « Idées » du guide.
- **Fournisseurs** (2026-11-06, `lib/suppliers.ts` testé, `routes/suppliers.ts` monté dans le routeur des Plans, `routes/supplierBook.ts` sur
  **`/api/suppliers`**, `components/plans/SuppliersTab.tsx`, dictionnaire `i18n/<langue>/suppliers.ts`, migration `20261114100000_plan_suppliers`) :
  fonction **à activer** (`fournisseurs`, groupe « Préparer en équipe », activée aussi par le type « Organisation »). **Carnet du Cercle**
  (**CircleSupplier** : nom, catégorie parmi `SUPPLIER_CATEGORIES`, contact, téléphone, email, site, adresse, notes ; `archivedAt`) gardé d'un
  événement à l'autre, et dans chaque Plan un **engagement** (**PlanSupplier** : `status` `todo → quote_requested → quote_received → confirmed →
  paid`, choisi en touchant l'étape sur une **frise** (`Stepper`, en avant comme en arrière ; aller à « Payé » ou en revenir : organisateurs),
  `onHold` = **« Mis de côté »** qui garde l'étape (« Reprendre » y ramène ; remplace l'ancien « abandonné », migration
  `20261115100000_supplier_hold`), `history` = journal réel des changements (replié « Historique (N) », 50 au plus), `steps` = arrivée à chaque étape, responsable parmi les participants, lot des Tâches, notes, montants devis /
  acompte / solde avec échéances et « payé », devise CHF / EUR), **PlanSupplierComment** (chiffré), **SupplierDocument** (PDF ou photos, 10 Mo,
  10 par fournisseur, 30 Mo par Plan, dans `STORAGE_DIR/suppliers/<planId>/`, effacés par `purgePlanFiles`) et **SupplierUse** (historique
  « Déjà utilisé pour… », `planId` SetNull : survit au Plan). **Pas d'appréciation** (choix de l'utilisateur). **Montants, documents et « Payé » :
  organisateurs seulement** — sauf réglage du Plan **`Plan.supplierVisibility` = `all`** (2026-11-15, demande de l'utilisateur, migration `20261130100000_supplier_visibility`, choix « Qui voit les devis, montants et documents ? » en tête de la rubrique pour les organisateurs, PUT `/plans/:id/suppliers/visibility`) : les participants du Plan les **voient en lecture seule** (`canSeeSupplierMoney`, `canSeeMoney` et `docToken` de GET `/:id/suppliers`) ; (créateur du Plan, créateur et organisateurs du Cercle, `canManageMoney`) — `maskEntry` retire montants et documents
  pour les autres (`documentCount` seulement) ; documents servis par GET `/api/suppliers/files/:id?t=` (jeton `purpose: 'supplier-docs'` 12 h,
  droits revérifiés). Ajouter un fournisseur (du carnet ou nouveau, créé aussi dans le carnet) : membres du Cercle ; faire avancer, responsable,
  lot, notes, commentaires : tout le monde qui voit le Plan ; retirer du Plan : la personne qui l'a ajouté ou un organisateur. Carnet complet :
  menu ⋯ de la colonne du Cercle (`SupplierBookModal` : modifier, archiver, supprimer si plus utilisé ; totaux pour les gestionnaires du Cercle).
  Notifications `plan_activity` avec `tab: 'fournisseurs'` (responsable confié, commentaire, confirmé à l'équipe sans montant) ; rappels
  (`sendSupplierReminders`, horaire, gated, dès 9 h) : acompte ou solde à payer dans les 3 jours (responsable + organisateurs, sans somme),
  relance d'un devis demandé depuis 7 jours. Section `fournisseurs` des pastilles « nouveau ». Récapitulatif PDF : liste, état, montants et total
  des confirmés. Fiche « Fournisseurs » du guide ; politique de confidentialité (6 novembre 2026). Pas dans la démo. Pas encore fait : « Contacts du
  jour », lien vers les Dépenses au paiement.
- **Père Noël secret** (2026-10-07, `lib/secretSanta.ts` testé, `routes/secretSanta.ts` monté dans le
  routeur des Plans, onglet `SecretSantaTab.tsx` ; **« Secret Santa » ajouté entre parenthèses** depuis le 2026-11-06 en français et en
  italien — nom de la fonction, type de Plan, rubrique, page `/pere-noel` (titre), bandeau et panneau de la page de connexion, guide — car tout le monde ne connaît pas le terme français) : 2e fonction **à activer** (`enabledFeatures`
  « pere_noel », case « Père Noël secret »). **La date du Plan = jour de l'échange des cadeaux**,
  obligatoire, et la fin du Plan vient après (`santaDateError`, création et PUT /plans/:id). Tables
  **SecretSanta** (budget, drawnAt, revealedAt, weekReminderSentAt), **SecretSantaWish** (liste
  d'envies), **SecretSantaExclusion** (paires à ne pas tirer), **SecretSantaPair** (giver → receiver,
  giftReady), **SecretSantaMessage** (messagerie anonyme d'une paire, chiffrée, `fromGiver`).
  Participants = « Je suis in » **avec un compte** (pas les réponses sans compte). Liste d'envies
  facultative mais **réponse attendue** : envies notées ou « Je n'ai pas d'envie particulière »
  (`SecretSantaWish.noWish`) ; statut `wish` / `none` / `pending` montré aux participants, et le tirage
  prévient s'il reste des réponses en attente. Les deux conversations anonymes sont visuellement
  opposées (rouge 🎁 « La personne que TU gâtes » / vert 🎅 « La personne qui TE gâte »).
  Création / modification : encadré `SantaDatesNote` (date = échange, fin après l'échange). Tirage (POST
  /santa/draw) **lancé par l'organisateur** (créateur du Plan ou gestionnaire du Cercle,
  `canManageSanta`), une seule fois (réservation atomique) : un seul grand cercle si possible, sinon
  toute attribution sans soi-même, exclusions respectées (`drawPairs`). **Règle d'or : GET /santa ne
  renvoie que la paire de la personne, jamais l'identité de son Père Noël** avant la révélation ; les
  notifications d'un message du Père Noël n'ont ni `from` ni `actorId`. Désistement après le tirage
  (« Je passe », exclusion, départ du Cercle) : `removeFromSanta` referme la chaîne ; arrivées :
  « Les ajouter au tirage » (`addToSanta`). « Refaire le tirage » efface paires et messages.
  **Révélation** (POST /santa/reveal) par l'organisateur, **seulement à partir de la date du Plan**
  (donc entre l'échange et la suppression). Rappels : une semaine avant (`sendSantaReminders`, cadeaux
  pas prêts) et dans l'email de la veille (« N'oublie pas le cadeau de … »). Notifications
  `santa_draw|santa_message|santa_reveal|santa_reminder` → onglet `pere_noel` (`?tab=pere_noel`).
  Temps réel : rechargement seulement, pas de pastille « nouveau » (tout y est privé). Pas encore
  dans les apps (version 1.0.7) ; présent dans la démo.
  **Croissance** (2026-11-14, campagne de fin d'année) : dans la rubrique, carte **« Tu fais aussi un Secret Santa ailleurs ? »** pour les
  participants qui n'organisent pas (`OrganizeOwnCard`, « Plus tard » mémorisé `evly_santa_own_<planId>`) ; après la révélation,
  **image story à partager** « Mon Père Noël secret était… <prénom> » signée EvLY (`lib/santaStory.ts`, canvas 1080 × 1920, `saveFile` :
  menu de partage dans les apps, téléchargement sur le site) et, en décembre, carte **« Nouvel An ensemble »** (Plan dans le même Cercle,
  pas pour un invité extérieur). Les deux boutons passent par l'événement **`evly-create-plan`** `{kind?, circleId?, title?}` écouté par
  DashboardPage (Cercle connu → `CreatePlanModal` ; sinon `KindCircleChooser` ou Cercle personnel). Textes `games.santa.growth`. Plan de
  campagne : `~/Desktop/01-EvLY/03_Marketing/03_Reseaux_sociaux/Campagne Secret Santa - plan jusqu'au 24 décembre.txt`.
- **Killer, Équipes, Cagnotte** (2026-10-07, 3 nouvelles fonctions **à activer**, `OPTIONAL_FEATURES`
  `killer` / `equipes` / `cagnotte`, onglets `KillerTab` / `TeamsTab` / `GiftPotTab`, routes montées dans
  le routeur des Plans, migration `20261007200000_killer_teams_gift_pot`). Organisateur = créateur du Plan
  ou gestionnaire du Cercle (comme le Père Noël secret). Notifications `killer` / `teams` / `pot` →
  `?tab=killer|equipes|cagnotte`. Temps réel : rechargement seulement (`realtime.ts`). Départs (« Je
  passe », exclusion, départ du Cercle) : **`removeFromPlanGames` / `removeFromGamesInCircle`
  (`lib/planGames.ts`)** retirent de tous les jeux (Père Noël, Killer, équipes) — à compléter pour tout
  nouveau jeu. Pas dans le récapitulatif PDF. Dans la démo : « Week-end au chalet 🏔️ » (Killer en
  cours, Les copains), « Tournoi de pétanque 🥇 » (championnat à moitié joué, Jeunesse de Montvert) et la
  cagnotte de l'« Anniversaire surprise de Tom » (`killerConfirm`, `recomputeStandings` dans `lib/demo.ts`).
  - **Killer** (`lib/killer.ts` testé, `routes/killer.ts`) : **KillerGame** (objets, lieux — listes par
    défaut modifiables avant le début, visibles par l'organisateur seul), **KillerPlayer** (mission en
    cours : `targetId`, `object`, `place` ; `claimedAt`, `kills`, `eliminatedAt`, `eliminatedById`).
    Joueurs = « Je suis in » avec un compte, 3 minimum. Une seule chaîne (`drawPairs`). Le tueur dit
    « J'ai eu ma cible » → la cible confirme (le tueur hérite de sa mission, `applyKill`) ou conteste.
    Départ / retrait par l'organisateur : `withdrawPlayer` (le chasseur reprend la mission). Arrivées :
    `insertPlayer`. `repairChain` répare à la lecture une chaîne cassée (compte supprimé). **Règle
    d'or : GET ne renvoie que la mission de la personne** ; nombre d'éliminations et « qui a eu qui »
    seulement à la fin (la victime apprend son tueur en confirmant). Mission cachée par défaut à l'écran.
  - **Équipes** (`lib/teams.ts` testé, `routes/teams.ts`) : **TeamDraw** (nombre d'équipes 2–8,
    `balanced`, `format` `league` / `knockout`), **TeamLevel** (1–3, organisateur seul), **Team** (nom,
    couleur — `TEAM_COLORS`), **TeamMember** (une équipe par personne et par Plan), **TeamMatch**. Joueurs =
    « Je suis in » **y compris les réponses sans compte**. Tirage « en serpent » (tailles égales à un
    près, équilibré par niveau). Championnat : `leagueSchedule` (cercle), `leagueStandings` (3/1/0, diff,
    buts). Élimination directe : exemptés au 1er tour, tour suivant créé quand le tour est complet,
    égalité → l'organisateur désigne le qualifié ; changer un qualifié recrée les tours suivants. Scores
    saisis par l'organisateur.
  - **Championnat amélioré** (2026-12-01, demande de l'utilisateur : à 2 équipes, une seule journée et rien pour continuer ; migration
    `20261211100000_team_legs`) : `TeamDraw.legs` (1 à 3, `MAX_LEGS`) = nombre de fois que chaque équipe rencontre les autres, choisi au
    lancement (`leagueSchedule(ids, legs)`, domicile / extérieur inversés à chaque manche ; proposé à 3 avec 2 équipes) ; **« Ajouter une
    journée »** (POST `/plans/:id/teams/rounds`, organisateur, `nextLeagueRound`, notification `teams` « 🔁 Nouvelle journée… ») ; **champion
    seulement sans égalité parfaite en tête** (`leagueLeader` : points, différence, buts ; avant, la première équipe gagnait même à égalité)
    et bandeau « 🤝 Égalité » avec le bouton (`tiedIds` de GET) ; journée en cours mise en avant (« Journée 2 sur 3 · En cours », calculée
    aussi par le client pour la démo), journées jouées repliées en bas. Fiche « Équipes » du guide.
  - **Joueurs ajoutés à la main** (2026-12-01, demande de l'utilisateur ; table **TeamGuest** : prénom, niveau, équipe, migration
    `20261212100000_team_guests`) : l'organisateur ajoute des prénoms de personnes sans l'app dans les réglages du tirage (`GuestPlayers`,
    POST / DELETE `/plans/:id/teams/guests`, 40 au plus) ; ils sont tirés, équilibrés, déplacés et comptés comme les autres. Présentés aux
    clients comme des participants avec un identifiant **`g_<id>`** (`guestPerson`, `guest: true`) — les apps installées les affichent donc
    dans les équipes et peuvent les déplacer ; jamais de notification. Dans le récapitulatif PDF.
  - **Cagnotte** (`lib/giftPot.ts` testé, `routes/giftPot.ts`) : **GiftPot** (pour qui, objectif, montant
    proposé, devise CHF/EUR, « comment payer » en texte libre, idée choisie, clôture, dernière relance),
    **GiftPledge** (montant, « J'ai payé », « Reçu » par l'organisateur), **GiftIdea** + **GiftIdeaVote**.
    Participer : tout membre du Plan avec un compte, quelle que soit sa réponse. **Montant de chacun
    visible par l'organisateur seul** ; les autres voient le total et qui participe. Pas d'argent qui
    transite par EvLY. Relance (sans participation / pas encore payé) au plus toutes les 12 h. Une
    participation reçue ne se retire plus. Rappel dans les réglages : cacher le Plan à la personne fêtée.
- **Le mot piège** (2026-10-08, `lib/wordGame.ts` testé, `routes/wordGame.ts` sur `/:id/words…`, onglet
  `WordTrapTab.tsx`, migration `20261008120000_word_trap`) : fonction **à activer** (`mot_piege`). Chacun doit
  faire dire secrètement un mot à sa cible ; « … l'a dit ! » → la cible confirme ou conteste (elle voit alors
  qui et le mot). **Démasquer** : la cible accuse un joueur ; juste → +1 point pour elle et nouvelle mission
  pour le piégeur ; faux → plus d'accusation pendant 30 min (`accuseBlockedUntil`). Deux modes au choix de
  l'organisateur : **`points` (défaut)** — personne n'est éliminé, chaque mot réussi = 1 point + nouvelle
  mission (autre cible, autre mot), fin à l'heure choisie (`endsAt`, vérifiée chaque minute par
  `endDueWordGames` dans `index.ts` et à la lecture) ou par l'organisateur ; **`elimination`** — la cible
  piégée sort, le piégeur reprend sa cible avec un nouveau mot, le dernier en jeu gagne. Tables
  **WordGame** (mode, niveaux `facile|moyen|difficile` de `DEFAULT_WORDS`, mots perso de l'organisateur,
  `usedWords` : jamais deux fois le même mot), **WordPlayer** (mission en cours, points), **WordMission**
  (historique : `open|success|unmasked|cancelled`, révélé à la fin). **Classement public en direct** ;
  missions secrètes jusqu'à la fin (règle d'or comme le Killer). Notifications `words` → `?tab=mot_piege`.
  Départs : `removeFromWordGame` dans `lib/planGames.ts`. Démo : partie en cours dans « Week-end au chalet »
  (`wordConfirm`, « Démasquer » réussit une fois sur deux).
- **Quiz** (2026-10-10, `lib/quiz.ts` testé, `routes/quiz.ts` monté dans le routeur des Plans, `components/plans/QuizTab.tsx`,
  migration `20261013100000_quiz`) : fonction **à activer** (`quiz`, catégorie Jouer). Tables **Quiz** (réglages : `timeLimit`
  10–60 s, `editorIds`, `status` `preparation|question|reveal|ended`, `currentIndex`, heures de début / fin de la question en
  cours), **QuizQuestion** (texte, 2 à 4 `options`, `correctIndex`, photo facultative = pièce jointe `quiz-…` envoyée par
  `POST /attachments/plans/:id?via=quiz`, masquée d'Infos et du ZIP), **QuizAnswer** (une par joueur et par question,
  `elapsedMs`, `points`). **Les personnes qui préparent les questions (`editorIds`, créateur du Plan ou gestionnaire du Cercle
  via POST /:id/quiz/edit) animent sans jouer** : elles seules voient questions et bonnes réponses. Joueurs = « Je suis in » et
  « Peut-être » avec un compte, sauf `editorIds`. Partie en direct : le serveur ouvre chaque question 3 s après (heures communes,
  `serverNow` pour corriger les horloges), refuse les réponses avant / après, **n'envoie le texte qu'à l'heure de début et la
  bonne réponse qu'au résultat**. Question close quand tout le monde a répondu, au temps écoulé (minuterie en mémoire, rattrapée à
  la lecture) ou par « Afficher la réponse » ; la personne qui anime passe à la suivante ; podium à la fin (notification aux
  joueurs absents, comme au lancement : type `quiz` → `?tab=quiz`). **Points : bonne réponse = 1000 → 500 selon la rapidité,
  mauvaise = 0** (`answerPoints`). Temps réel : événement `quiz-updated` dans `plan:{id}` (écritures exclues de
  `broadcastWrites`) ; `QuizLiveHost` (PlanDetail) ouvre la partie en plein écran chez les membres. **Écran de salle** : page
  publique `/ecran?t=<jeton>` (`QuizScreenPage`, GET `/api/quiz-screen/:token`, jeton `purpose: 'quiz-screen'` 24 h donné par
  GET /:id/quiz/screen-link, rechargement chaque seconde, jeton photo au nom de la personne qui anime seulement quand la question
  a une photo). « Rejouer » efface les réponses, garde les questions. Démo : « Soirée quiz au village » (Jeunesse), partie terminée, podium (Alex gagne), Plan « Terminé ».
- **En bref** (2026-10-11, synthèse d'un Plan vue par la personne, `lib/planSummary.ts` testé, `routes/planSummary.ts` monté
  dans le routeur des Plans, `components/plans/PlanSummarySheet.tsx`) : GET `/plans/:id/summary`, **réservé aux « Je suis in » et
  « Peut-être »** (403 sinon). Renvoie seulement ce qui concerne la personne, rubrique par rubrique et en respectant les fonctions
  masquées / à activer : réponses (+ liste d'attente), première ligne des informations importantes, **son trajet** (conducteur,
  passager, en recherche, ou places proposées), « qui apporte quoi » (ce qu'elle apporte — `claimedBy` contient le **pseudo** —,
  ce qui manque), **ses comptes** (virements suggérés qui la concernent), sa cagnotte, ses postes de bénévole, ses tâches pas terminées (`tasks`), votes et matchs qui
  l'attendent, nombre de photos (comme le ZIP). Pas de table. Ouverte **seulement** par le bouton « En bref » de `PlanCard` (prop `onSummary`,
  `PlanList`) — depuis le 2026-11-03, plus de carte ni d'icône dans la fiche du Plan (demande de l'utilisateur : En bref sert à ne pas ouvrir le Plan) ; chaque ligne
  ouvre sa rubrique. **« Copier le résumé »** : texte sans rien de personnel (date, lieu, qui vient, infos importantes, places
  libres, ce qui manque) + lien `/invitation?token=…` (réponse sans compte). Démo : calculée dans `lib/demo.ts` (`demoSummary`) à
  partir des données en mémoire. Fiche « En bref » dans le guide.
- **Rubrique Membres** (2026-11-01, `MembresTab`, `lib/planPending.ts` testé, migration `20261108100000_plan_nudge`) : résumé
  « 12 in · 2 peut-être · 1 absent(s) · 5 sans réponse » qui sert de filtre, puis groupes Je suis in / Peut-être / liste d'attente /
  Absent(e) / **Pas encore répondu** (GET /plans/:id renvoie `pending` = membres des Cercles du Plan sans réponse, sauf personnes à qui il
  est caché, liste d'attente et réponses sans compte ; jamais à un invité externe ni si la liste est réservée ; pas pour un Plan terminé).
  **Relance** : POST `/plans/:id/nudge`, créateur du Plan et organisateurs du Cercle, une fois par 24 h (`Plan.lastNudgeAt`, réservation
  atomique, `canNudge` / `nextNudgeAt`), notification `plan_activity` « ⏰ @x attend ta réponse » (mode silencieux respecté). « · N sans
  réponse » dans l'en-tête du Plan. Bouton **« Inviter »** en tête de la rubrique (2026-11-04, `onInvite`, membres du Plan, Plan pas terminé). Démo : `demoPlanWithPending`. Fiche « Répondre et liste d'attente » du guide.
- **Accompagnants** (2026-11-13, demande de l'utilisateur, `lib/party.ts` testé, migration `20261125100000_party_size`) :
  `PlanMember.partySize` = **nombre total de personnes qui viennent avec la réponse, la personne comprise** (1 par défaut, jamais « +x ») ;
  `Plan.companionsMax` = accompagnants permis par réponse (**5 par défaut**, 0 = désactivé ; Assemblée créée à 0), réglage `CompanionsField`
  de `PartyStepper.tsx` dans la ligne « Participants » de création / modification (lecture dans `PlanSettingsModal`) ; le baisser ramène
  les réponses au nouveau maximum. **Les places comptent toutes ces personnes** : `occupiedCount` = somme des `partySize` (« in » et
  « peut-être »), `hasFreeSpot(plan, userId, need)`, `maskMembers` (`participantCount`), page d'invitation (`isFull`, `places`).
  PUT `/plans/:id/party {size, userId?}` : pour soi, ou pour un autre par le créateur du Plan et les organisateurs du Cercle ; refus si la
  limite serait dépassée (409) ; baisse = `promoteFromWaitlist`. « Je passe » remet à 1. Client : compteur − n + (`PartyStepper`) sur
  sa propre ligne de la rubrique Membres (l'organisation touche le nombre d'une autre ligne pour l'ouvrir), total « N personnes viennent
  en tout » en haut (`comingCount` de `lib/places.ts`, aussi sur les cartes et l'en-tête du Plan) ; Mode annonce (pas de rubrique
  Membres) : sous les réponses ; réponse sans compte : sur `/invitation` — **dans ces deux cas, rien n'est demandé** (demande de
  l'utilisateur : pas de question à chaque Plan) : un lien discret « + Vous venez à plusieurs ? » (`PartyReveal`) ouvre le compteur,
  ouvert d'office si plus d'une personne est déjà indiquée (`partySize` de POST
  `/api/invite/:token/respond`, `companionsMax` et `me.partySize` dans l'aperçu). Démo : désactivé (`companionsMax` absent). Pas
  encore dans « En bref », le récapitulatif PDF ni l'aperçu des liens. Fiche « Répondre et liste d'attente » du guide.
- **Index de performance** (2026-11-11, migration `20261123100000_perf_indexes`) : `Message (planId, createdAt)`, `Message (parentId)`,
  `CircleMember (circleId)`, `PlanMember (planId)` — les clés primaires commencent par `userId` et ne servaient pas aux recherches par Cercle / Plan.
- **PlanMember** : userId+planId, rsvp ("in" par défaut), joinedAt, seen (Json,
  2026-10-01 : date de dernière consultation de chaque onglet). Depuis le 2026-10-14, les participants sont
  toujours renvoyés **dans l'ordre d'arrivée** (`orderBy: { joinedAt: 'asc' }` sur tous les includes `members`) et la
  rubrique Membres est une seule liste dans cet ordre, la réponse sur chaque ligne.
- **Pastilles « nouveau »** (2026-10-01, `lib/planActivity.ts`) :
  **PlanActivity** (planId+section → date de dernière activité ; sections
  `chat`, `infos`, `trajets`, `membres`, `votes`, `depenses`). Mise à jour
  par `touchPlanSection` : dans `broadcastWrites` (`lib/realtime.ts`, le
  champ `section` du WriteTarget, déduit de la route), dans le handler
  socket `send-message` et dans les routes du covoiturage. L'auteur est
  marqué « vu » pour l'onglet touché ; un nouveau participant (join, lien
  invité) est marqué « vu » partout (`markAllSeen`). GET /plans, GET
  /plans/:id et GET /circles/:id/plans renvoient `unseen` (onglets non vus
  par la personne). POST /plans/:id/seen {section} efface — **exclu de la
  diffusion temps réel** (sinon boucle de rechargements). Client :
  pastille orange sur l'onglet (`PlanDetail`, l'onglet affiché est marqué
  vu automatiquement, y compris après un rechargement en direct) et sur la
  carte (`PlanCard`, `unseen` non vide ou notification). Une écriture avec
  section rafraîchit aussi la liste du Cercle (`circleWide`).
  Cercles (2026-10-01) : GET /circles renvoie `hasUnseen` (un de mes Plans
  à venir du Cercle a un onglet non vu) ; `DashboardPage` combine ce
  drapeau, les notifications reçues (`useUnread`) et, pour le Cercle ouvert,
  les cartes de ses Plans (`circlesWithNews`) ; `handlePlanUpdated` remet
  le drapeau à jour dès qu'un onglet est marqué vu.
  **Cloche des notifications** (2026-10-02) : en bas de la barre latérale
  (`CircleSidebar`, nombre = Cercles avec du nouveau), ouvre
  `components/ui/NotificationCenter.tsx` : Plans avec onglets non vus (GET
  /plans, `unseen` — couvre ce qui s'est passé app fermée), demandes
  d'adhésion en attente, et « À voir » = notifications reçues dans l'app
  (`localStorage` `evly_notif_history_<userId>`, 30 dernières, 7 jours,
  DashboardPage), retirées dès que le Plan / sondage / Cercle concerné est
  ouvert (`dismissHistory`). Toucher une notification l'efface **de la cloche seulement**
  (2026-10-03, demande explicite de l'utilisateur) : les pastilles des onglets et des cartes
  restent jusqu'à ce que l'onglet soit consulté. Les Plans avec du nouveau sont chargés par
  DashboardPage (`bellPlans`, GET /plans qui renvoie aussi `unseenAt`, date de la dernière
  activité non vue — `unseenDetails` dans `lib/planActivity.ts`) ; l'effacement est une date
  par Plan sur l'appareil (`evly_bell_dismissed_<userId>`), l'entrée revient si `unseenAt` est
  plus récent. Toucher un Plan l'ouvre sur son premier onglet non vu (prop `openTab` de
  `PlanDetail`) ; « Tout effacer » vide la cloche **et, depuis le 2026-10-13 (demande de l'utilisateur), enlève tous
  les points orange** : POST /plans/seen-all marque vus tous les onglets de tous mes Plans en cours, `clearAll` de
  `useUnread` (invitations et demandes d'adhésion restent, elles attendent une réponse). Toucher une seule notification
  efface toujours seulement son entrée de la cloche. Le nombre sur la cloche compte ses entrées (Plans, « À voir »
  regroupés par Plan / sondage, invitations).
  **Date et heure sur chaque entrée** (2026-11-13, `whenLabel` / `When` de `NotificationCenter`) : « aujourd’hui, 14:32 », « hier, … »,
  sinon « 12 nov., 14:32 » — notifications reçues (`at`), Plans (`unseenAt`), invitations (`createdAt`), demandes (la plus récente),
  discussions (`chatLast.at`).
  **Cloche détaillée et mise en évidence des changements** (2026-11-17, demande de l'utilisateur : « on ne voit pas grand-chose ») :
  la carte d'un Plan dans la cloche montre le titre en entier, **ce qui s'est passé** (GET /plans renvoie `unseenCounts` —
  `unseenCounts()` de `lib/planActivity.ts` : nombre de nouveaux messages et de qui, nouvelles réponses et de qui — et les notifications
  reçues de ce Plan, retirées de « À voir ») et **une pastille orange par rubrique** qui l'ouvre directement (`openPlanFromBell(plan, tab)`).
  Dans le Plan, **ce qui a changé depuis la visite précédente est entouré d'orange avec « Nouveau »** (`lib/newSince.tsx` : `NewSinceProvider`
  dans `PlanDetail`, `useIsNew(section, date, auteur)`, `NEW_CLASS`, `NewBadge`) : messages (trait « Nouveaux messages » avant le premier),
  membres arrivés ou réponse changée (`PlanMember.rsvpAt`, migration `20261201100000_plan_member_rsvp_at`, posé par PUT /:id/rsvp),
  sondages, dépenses, trajets, photos d'Infos, tâches, postes du planning ; jamais ce qu'on a fait soi-même. Dates de référence : `seenAt`
  (dernière visite de chaque rubrique) renvoyé par GET /plans, GET /plans/:id et GET /circles/:id/plans, et `previous` renvoyé par POST
  /plans/:id/seen ; PlanDetail garde la plus ancienne connue pendant la visite (sinon la marque « vu » l'effacerait aussitôt). À la visite
  suivante, tout revient à la normale. Fiche « Notifications et cloche » du guide.
  Bouton retour Android : ferme le panneau. Apps :
  à l'ouverture et à chaque retour, les notifications EvLY du volet du
  téléphone sont effacées (`clearDeliveredNotifications`), **sans** être
  importées dans la cloche (essayé : doublons avec la copie reçue par socket).
- **PlanDeleteVote**, **PlanChangeLog**
- **Message** : content, authorId, planId, parentId? (fils de réponse,
  self-relation "MessageReplies", cascade), editedAt?, deletedAt?
  (2026-10-01) : l'auteur modifie ou supprime son message **pendant 15
  minutes** (`lib/messageEdit.ts`, miroir client
  `components/chat/MessageEditing.tsx`). Chat des Plans : événements socket
  `edit-message` / `delete-message` → `message-updated` dans `plan:{id}` ;
  une mention ajoutée en modifiant notifie dans l'app (pas d'email).
  Chat des sondages : PUT/DELETE /circles/polls/messages/:id →
  `poll-message-updated` vers l'audience. Suppression : `content` vidé en
  base (plus aucun texte conservé), le message reste affiché « Message
  supprimé » ; `withPlainContent` renvoie un contenu vide pour un message
  supprimé. Mêmes colonnes sur **CirclePollMessage**, recopiées à la
  conversion en Plan.
  **Photos dans le chat** (2026-10-03) : `Message.attachmentId` (unique,
  SetNull). Le client envoie la photo par POST
  `/attachments/plans/:id?via=chat` (images seulement, chat **et** fichiers
  actifs ; pas de notification `plan_activity` « fichier », le message suffit),
  puis `send-message` avec `attachmentId` (texte facultatif = légende ; le
  serveur vérifie même Plan, même auteur, image, pas déjà publiée). La photo
  est un fichier du Plan comme un autre (visible dans Infos) ; supprimer le
  message supprime la photo (Cloudinary compris), supprimer la photo dans
  Infos laisse le message affiché « Photo retirée ». Depuis le 2026-10-08, **la personne qui a mis une photo
  (ou un fichier) peut la supprimer à tout moment** (en plus du créateur du Plan) : corbeille visible sur écran
  tactile dans Infos (avant : au survol seulement), et « Supprimer la photo » dans la visionneuse du chat
  (au-delà des 15 minutes de modification du message) ; le serveur émet alors `message-updated`. Includes partagés dans
  `lib/messageInclude.ts`. Chat des sondages : pas de photos.
  **Messages vocaux** (2026-10-07) : bouton micro à la place d'« Envoyer » quand la saisie est
  vide (`ChatInput`, `MediaRecorder`, 2 min max, corbeille pour annuler). Même chemin qu'une photo :
  POST `?via=chat` accepte `audio/*`, stocké chez Cloudinary en **`resource_type: 'video'`**, puis
  `send-message` avec `attachmentId` (le serveur accepte image ou audio « video »). Durée dans le nom
  du fichier (`vocal-23s.webm`, `voiceSeconds` dans `lib/media.ts`, pas de colonne). Lecture
  (`VoiceMessage.tsx`) : `/view?format=mp3` = converti en MP3 par Cloudinary (un WebM enregistré sur
  Android ne se lit pas sur iPhone), chargé en mémoire au premier appui (Safari ne lit pas un son
  servi sans Range). Pas de « Modifier » (seulement supprimer, fichier compris), absents de l'onglet
  Infos (`isVoiceNote`), aperçu des notifications « 🎤 Message vocal ». Apps : `RECORD_AUDIO` +
  `MODIFY_AUDIO_SETTINGS` dans `AndroidManifest.xml`, texte `NSMicrophoneUsageDescription` iOS.
  Pas dans la démo (envoi refusé comme les photos).
  **Calendrier** (même date) : `components/ui/DateTimeField.tsx` remplace tous les champs natifs
  `datetime-local` / `date` (listes défilantes sur téléphone, sans jour de la semaine) ; même format
  de valeur (« AAAA-MM-JJTHH:MM »). Le chat propose aussi « Prendre une photo » / « Choisir dans la
  galerie » sur écran tactile (le sélecteur Android n'ouvrait que la galerie).
- **Brouillons des chats** (2026-12-05, `lib/chatDraft.ts`) : le texte écrit mais pas envoyé reste dans le champ quand on quitte le chat (autre onglet, autre écran, app fermée) et qu'on y revient — prop `draftKey` de `ChatInput` (`plan:<id>`, `circle:<id>`, `poll:<id>`), `localStorage` `evly_draft_<userId>_<clé>`, effacé à l'envoi, quand le champ est vidé, après 14 jours (`pruneDrafts` au démarrage) et à la déconnexion (`clearDrafts`). Rien n'est envoyé au serveur.
- **Réponses dans le chat d'un Plan** (2026-11-13, demande de l'utilisateur : la réponse était cachée sous « N réponses » et on ne
  pouvait pas répondre à une réponse ; migration `20261124100000_message_quote`) : `Message.quoteId` (SetNull) = message auquel on
  répond, **affiché en citation au-dessus de la réponse** (`QuoteBlock` de `ChatMessage`, auteur + 2 lignes ; toucher = défiler jusqu'au
  message d'origine, entouré un instant, `jumpToMessage` de `PlanDetail`) ; les réponses restent dans le fil, dans l'ordre d'arrivée.
  « Répondre » sous **chaque** message, réponses comprises. Socket `send-message` avec `replyToId` (nouvelles apps) : `quoteId` = la
  cible, `parentId` = la racine de son fil, pour que **les apps installées** (qui envoient `parentId` et lisent GET `/:id/messages` sans
  `all`) gardent leur affichage « N réponses ». GET `/plans/:id/messages?all=1` = tout le chat (400 derniers). `messageInclude` ajoute
  `quote` et `parent` (extrait de 160 caractères déchiffré par `withPlainContent`, vide si supprimé) ; une ancienne réponse sans
  `quoteId` cite son `parent`. Citation d'une personne masquée : « Message masqué ». Démo : réponses en mémoire avec citation.
- **MessageReaction** : messageId+userId+emoji (unique), pour les réactions
  emoji temps réel. **Mêmes 16 réactions dans tous les chats** (2026-10-19) : liste unique `REACTION_EMOJIS`
  (`server/src/lib/reactions.ts`, miroir `client/src/lib/reactions.ts`), vérifiée par le serveur (`isAllowedReaction` : socket
  `toggle-reaction`, discussion du Cercle, sondages) ; panneau sur deux lignes (8 × 2) dans le chat des Plans. Chat des sondages
  de dates : table **CirclePollMessageReaction** (migration `20261023100000_poll_message_reactions`), POST
  `/circles/polls/messages/:id/reactions` (bascule, `poll-message-updated` vers l'audience), recopiées dans `MessageReaction`
  quand le sondage devient un Plan. Barre de réactions : sur ordinateur, bouton 😊 qui apparaît au survol du message et l'ouvre au clic (depuis le 2026-10-26 ; avant, la barre s'ouvrait au simple survol, gênant) ; sur écran tactile (`hover: none`),
  un appui sur le message l'ouvre et l'appui suivant, n'importe où, la ferme (`ChatMessage`).
  Liens web (`https://`, `www.`) cliquables dans les deux chats (`renderContent`, exporté de
  `ChatMessage` et utilisé par `PollDetail`).
  **Emojis et photos** (2026-10-26) : dans le texte, les emojis sont agrandis (`withEmojis`, `EMOJI_RE` de `ChatMessage` : drapeaux,
  teintes, séquences ZWJ) ; un message fait seulement d'emojis (6 au plus, `isEmojiOnly`) s'affiche en grand sans bulle
  (`EMOJI_ONLY_CLASS`) — chats des Plans, discussion du Cercle, sondages de dates. **Photo d'un chat : appui long = réactions**
  (`hooks/useLongPress.ts`, `consumed()` empêche l'ouverture en grand qui suivrait ; menu système du téléphone bloqué), appui court =
  visionneuse ; discussion du Cercle : l'appui long ouvre le choix des 16 réactions.
- **Poll** / **PollOption** / **PollVote** : sondages ; `Poll.anonymous`
  (bool) — si vrai, l'API anonymise les userId des votes des autres membres
  dans la réponse (voir `anonymizePoll`/`anonymizePlanPolls` dans
  `plans.ts`), la UI ne s'appuyait déjà que sur les comptes donc c'est
  surtout une protection côté API contre l'inspection réseau
- **Supprimer un sondage** (2026-10-12, DELETE /plans/polls/:pollId, corbeille sur la carte du sondage dans `VotesTab`) :
  créateur du Plan et gestionnaires du Cercle, ou **tous les participants membres du Cercle si `editMode` = `all`** (même
  règle que les dates et le lieu, choix de l'utilisateur) ; `canDeletePolls` renvoyé par GET /plans/:id.
- **Match de groupe** (2026-10-09, `lib/matchPoll.ts` testé, `routes/matchPoll.ts` monté dans le routeur des
  Plans, `components/plans/MatchSection.tsx`, migration `20261009180000_match_polls`) : dans l'onglet Votes, **à
  côté** du sondage classique (« 🗳️ Sondage » / « ❤️ Match »), soumis à la fonction `votes`. Tables **MatchPoll**
  (question, anonyme, échéance facultative, `chosenOptionId`, `closedAt`), **MatchOption** (proposition, précision,
  lien, **photo facultative** = fichier du Plan envoyé par `POST /attachments/plans/:id?via=match`, nommé `match-…`,
  **masqué de l'onglet Infos et du ZIP de photos**, supprimé avec la proposition / le match ; `matchedAt`),
  **MatchSwipe** (oui / non). Joueurs = « Je suis in » / « Peut-être » avec un compte. Cartes plein écran
  (`SwipeDeck` : glisser ou boutons ✖️ / 💚, flèches du clavier, annuler), ordre mélangé propre à chacun
  (`deckOrder`). **Personne ne voit les réponses des autres avant d'avoir fini ses cartes** (ou échéance passée,
  match clos) ; **match = oui de tous les joueurs** (`isUnanimous`), visible de tous et notifié une seule fois.
  **Tout participant peut ajouter des propositions** (15 max). **Gagnant = la proposition qui a le plus de oui**
  (depuis le 2026-11-01, demande de l'utilisateur : avant, le créateur du Plan pouvait « Choisir » n'importe quelle proposition, et un
  match des citrouilles a été « décidé » sur une proposition à 2 oui sur 5) : `finalizeMatch` (`lib/matchPoll.ts`, `topOptionIds` testé)
  clôt le match quand tous les joueurs ont fini, à l'échéance (`finalizeDueMatches`, toutes les 15 min, gated) ou sur « Clore le match
  maintenant » du créateur du Plan (POST `/matches/:id/close`, avertissement s'il manque des joueurs) ; **ex aequo → tirage au sort par le
  serveur** (`MatchPoll.tieDraw`, migration `20261110100000_match_tie_draw`) ; aucun oui → pas de gagnant. GET /:id/matches corrige aussi un
  match déjà clos dont le choix n'est pas le plus voté (anciens matchs) ; notification « 🏆 Résultat du match… » à chaque joueur. Le créateur
  du Plan peut ensuite **ajouter le gagnant aux informations importantes** (POST `/matches/:id/apply`, une seule fois, historique
  `PlanChangeLog`) — **plus de report dans le lieu** : le match sert à toutes sortes de votes (lieu, menu, plus belle citrouille…).
  Personne ne choisit autre chose : `canChoose` vaut toujours faux (les apps ≤ 1.0.42 n'affichent plus « Choisir »), l'ancienne route
  `/choose` n'accepte que le gagnant. Client : bandeau « 🏆 Gagnant » (« égalité avec … : tiré au sort »), étiquette « En tête » pendant le jeu. Rappel la veille de l'échéance (`sendMatchReminders`, horaire). Notifications `match` →
  `?tab=votes`. Démo : « Où va-t-on pour l'afterwork ? » (Best collègues ; vue complète de Sarah dans
  `DEMO_FULL /plans/:id/matches`, `findDemoMatch` / `revealDemoMatch`).
- **Qui s'y colle ?** (2026-10-09, roue de la décision, `lib/wheel.ts` testé, `routes/wheel.ts` monté dans le
  routeur des Plans, `components/plans/WheelSection.tsx`, migration `20261010100000_wheels`) : 3e choix de l'onglet
  Votes, soumis à la fonction `votes`. Tables **Wheel** (question, `excludedUserIds` = personnes **retirées
  volontairement**, `noRepeat` « pas deux fois la même personne ») et **WheelSpin** (gagnant + copie des
  candidats, retirés et déjà tombés au moment du tirage). Sur la roue : « Je suis in » et « Peut-être », **réponses
  sans compte comprises**. **Tout participant** crée, retire / remet des personnes (PUT) et lance ; suppression par
  son créateur ou le créateur du Plan. **Le serveur tire le résultat** (`crypto.randomInt`) et fixe une heure de
  départ commune (`startAt` = maintenant + 3 s, rotation 5 s, 409 pendant qu'elle tourne) ; événement socket
  `wheel-spin` dans `plan:{id}` → `WheelSpinHost` (PlanDetail, quel que soit l'onglet) ouvre la roue plein écran,
  synchronisée avec `serverNow` : tous les téléphones s'arrêtent au même instant sur le même nom. Pendant la
  rotation, la carte cache le résultat (« La roue tourne… / Regarder »). **Le résultat affiche les noms des
  personnes retirées volontairement** (et des déjà tombées) ; « Revoir », tirages précédents. Notification `wheel`
  (→ `?tab=votes`) à l'arrêt de la roue, seulement aux comptes qui ne regardent pas le Plan. Démo : « Qui fait la
  vaisselle ? » (Noël en famille, Mamie retirée, un tirage fait ; `findDemoWheel` / `refreshDemoWheel`).
- **Assemblée** (2026-10-09, `lib/assembly.ts` testé, `routes/assembly.ts` monté dans le routeur des Plans, PV
  `lib/assemblyPv.ts`, onglet `AssemblyTab.tsx`, migration `20261011100000_assembly`) : fonction **à activer**
  (`assemblee`, catégorie Organiser). La date du Plan = celle de l'assemblée. Organisateur = créateur du Plan ou
  gestionnaire du Cercle (`canManageAssembly`) ; **secrétaire** facultatif (notes du PV, téléchargement du PV).
  Tables **Assembly** (réglages : `nonVoterIds` = membres décochés des votants, procurations autorisées + maximum par
  personne, quorum `none|count|percent`, `codeCheckIn` + `checkInCode` à 4 chiffres, `hybrid`, `noticeDays`,
  `convokedAt|openedAt|closedAt`), **AssemblyItem** (point de l'ordre du jour `info|vote|election`, documents =
  `attachmentIds` envoyés par `POST /attachments/plans/:id?via=assemblee` — possible sans « Photos et fichiers » —,
  notes, `secret`, majorité `simple|absolute|two_thirds`, `seats`, statut `pending|open|closed|tacit`,
  `eligibleVotes` figé à l'ouverture), **AssemblyCandidate**, **AssemblyVoter** (qui a voté et pour qui ; le choix
  seulement à main levée), **AssemblyBallot** (bulletin, id uuid, **sans personne ni date** : vote secret),
  **AssemblyProxy**, **AssemblyAttendance** (`remote`). Personnes référencées par id, sans relation. **Votants =
  membres du Cercle (comptes normaux) moins `nonVoterIds`** ; invités externes et réponses sans compte voient
  l'ordre du jour, rien du Cercle. **Seules les personnes pointées présentes votent** (organisateur qui coche, code
  de la salle, ou « à distance » si hybride) ; une procuration vaut tant que la personne qui l'a donnée n'est pas
  présente et que celle qui la porte l'est (`votingRights`), et se donne / retire seulement avant l'ouverture.
  Quorum = présents votants + procurations valables. Un seul vote ouvert à la fois ; résultat visible à la
  clôture ; « Annuler » efface les voix ; « sans scrutin » (acclamation / élection tacite) ; égalité à une élection
  → l'organisateur départage (`/elect`). Convocation : app + push à tous les membres du Cercle (**même Cercle en
  silence** : pas de bulle) et, depuis le 2026-10-23, **email à tous les membres du Cercle quel que soit leur réglage de notifications**
  (convocation officielle, comptes avec email vérifié, votants ou non) **plus une copie à la personne qui convoque** (« Copie de la convocation
  envoyée à N membres »), 1 / 10 min. Notifications `assembly` et **`assembly_vote` (ouverture d'un vote,
  exemptée du mode silencieux)** → `?tab=assemblee`. **PV** (GET /:id/assembly/pv, organisateur et secrétaire,
  « projet » tant que l'assemblée n'est pas close) : **prénom et nom** des présents, procurations, excusés,
  quorum, chaque point avec notes, résultats (noms à main levée), élus, signatures ; **envoyé par email au créateur
  du Plan seul** à la clôture. **Pointage** (2026-10-31) : **les deux façons sont toujours possibles** depuis le 2026-11-01 — chacun se pointe
  avec le code de la salle sur son téléphone, l'organisateur coche les autres. Plus de réglage : `Assembly.codeCheckIn` n'est plus lu,
  GET renvoie toujours `codeCheckIn: true` (les apps installées affichent alors le champ du code) ; « Afficher le code en
  grand » (`RoomCodeScreen`, plein écran à projeter : code, QR code, nombre de présents) ; le QR code ouvre
  `/dashboard?planId=…&tab=assemblee&code=1234` (`lib/assemblyCode.ts`, code gardé en `sessionStorage` puis pointage automatique ;
  sans connexion, `Protected` renvoie vers `/auth?redirect=` pour toute adresse `/dashboard?…`) ; carte « 📍 Pointe ta présence » en
  tête de la rubrique pour qui n'est pas pointé (`CheckInCard`) ; liste de présence de l'organisateur : barre de progression,
  recherche dès 10 membres, « Pas encore pointés » puis « Présents ». Bouton « Réglages » écrit (plus seulement une icône). Démo :
  liste de présence et pointage par code simulés. **Description d'un point mise en forme** (2026-10-31) : fenêtre « Nouveau point »
  large, `RichTextArea` (gras, listes, « Agrandir »), 2 000 caractères visibles (`parseRichInput` dans `parseItemInput`), affichée par
  `RichText`, dans la convocation (`richTextToHtml`) et dans le PV (`writeRichText` de `lib/pdfText.ts`, partagé avec le récapitulatif).
  **Présents sans téléphone** (2026-11-01) : **isoloir** — dans le vote en cours, l'organisateur choisit une personne présente et la
  fait voter sur son appareil (`KioskBallot`, POST `/vote` avec `forUserId`, organisateur seulement ; `AssemblyVoter.userId` = la
  personne ; GET renvoie aux organisateurs `members[].mandates` et `items[].votedIds`). Le **vote sur papier** (décompte saisi par
  l'organisateur) a été essayé puis **retiré le même jour** à la demande de l'utilisateur (trop compliqué) : colonnes
  `AssemblyAttendance.paper` / `AssemblyBallot.paper` gardées (migration `20261107100000_assembly_paper`) mais plus lues.
  **Participants sans EvLY** (2026-11-01, migration `20261109100000_assembly_guests`, table **AssemblyGuest** : prénom, nom, `isVoter`) :
  l'organisateur les ajoute à la main en bas de la liste de présence (« Ajouter une personne sans EvLY », POST / DELETE
  `/:id/assembly/guests`, retrait refusé s'ils ont voté). `people()` de `routes/assembly.ts` les ajoute aux membres et aux votants (quorum
  compris, même absents) ; leur id sert de « personne » dans le pointage, l'isoloir, les candidats et le PV (`assemblyPv.ts`). Pas de
  procuration, de convocation ni de notification. Étiquette « sans EvLY » ; hors de la liste « Membres votants » des réglages.
  **Démo de l'assemblée complète** (même date) : en plus du vote, l'organisateur (Alex) peut y ajouter / modifier / supprimer / déplacer
  un point, enregistrer les réglages, annuler un vote, décider sans scrutin, départager, clore et rouvrir, pointer (liste, code)
  et faire voter sur son appareil ; le PV et le récapitulatif restent les PDF fixes générés une fois (`scripts/demo-site/pdf.js`).
  **Assemblée « Réservé à… » / « Caché à… »** (2026-11-01) : les personnes à qui le Plan est caché (`PlanExclusion`) ne font pas partie
  de l'assemblée — `circleVoters(plan, …)` les écarte (votants, liste de présence, candidats, notifications, quorum), comme le PV
  (`assemblyPv.ts`) et l'email de convocation (`planExclusions: { none: … }`).
  **Aide de l'onglet** (2026-11-01, bouton « Aide » à côté de « Réglages », pour tout le monde) : `AssemblyHelp` + textes
  `components/plans/assemblyHelp/{fr,de,it,en}.tsx` — 10 étapes dépliables (réglages, ordre du jour, convocation, procurations,
  ouverture, présences, séance, votes, vote sans téléphone sur l'appareil de l'organisation, clôture et PV) et « Ce que font les membres ». **À tenir à jour dans les
  4 langues à chaque changement de l'assemblée.**
  **Notes du PV** mises en forme de la même façon (même date, `RichTextArea` de 8 lignes, 12 en grand, 4 000 caractères visibles,
  `parseRichInput` dans PUT `/assembly/items/:id/notes`, PV par `writeRichText`).
  **Vote dans l'ordre du jour** (2026-10-31) : le vote ou l'élection en cours s'affiche dans la carte de son point (`VoteCard` dans
  `ItemCard`), plus en tête de la rubrique ; un bandeau collé en haut « Vote en cours… Aller au vote » y fait défiler. **Point en grand**
  (`ItemFocus`, icône ⤢ de chaque point, pour tout le monde) : un seul point en plein écran, texte agrandi, vote possible, « Précédent » /
  « Point suivant » ou flèches du clavier, Échap ou retour Android pour fermer (local à chaque appareil, rien n'est synchronisé).
  Politique de confidentialité mise à jour (9 octobre 2026). Démo : « Assemblée générale
  2026 » (Jeunesse de Montvert, ouverte, comptes adoptés, vote de la cotisation en cours : Alex vote pour lui et
  pour Chloé, puis peut clore le vote — `findDemoAssemblyItem`).
- **BringItem** : liste "qui apporte quoi" — **partie intégrante de l'onglet Dépenses**
  depuis le 2026-10-04 (`BringItemsSection.tsx`, en tête de `DepensesTab`) : désactiver les
  Dépenses la masque aussi et le serveur refuse ajout et « Je prends ça » ; pastille et
  notifications sur l'onglet Dépenses. Depuis le 2026-10-05 : **quantité facultative** en texte
  libre (`BringItem.quantity`, 30 caractères, « 3 kg »), **modifier** (crayon, PUT
  /plans/items/:itemId : texte et quantité, « Je prends ça » conservé) et **retirer** (corbeille,
  DELETE /plans/items/:itemId) — par son auteur (`BringItem.createdById`, renseigné depuis cette
  date) ou le créateur du Plan ; les anciens éléments sans auteur, le créateur seul
- **Attachment** : fichiers Cloudinary liés à un Plan (url, publicId,
  resourceType, mimeType, size) — les images sont affichées en galerie
  séparée dans InfosTab, les autres types en liste de fichiers
- **Devises des dépenses** (2026-09-29) : `Expense.currency` et
  `Reimbursement.currency` = `CHF` (défaut) ou `EUR`, choisie à chaque
  saisie (le formulaire propose la devise de la dernière dépense du Plan,
  `defaultCurrency` dans GET /:id/expenses). **Aucune conversion** : les
  comptes sont tenus séparément par devise (`computeByCurrency` dans
  `lib/expenses.ts`) — un solde par devise et par membre (`balances[].amounts`),
  des virements suggérés avec leur `currency`, un remboursement enregistré
  dans la devise du virement. L'email de résumé de fin de Plan affiche
  chaque montant dans sa devise (`formatAmount`, format `fr-CH`). La
  migration a mis `EUR` sur toutes les dépenses et remboursements
  existants (tout s'affichait en € avant cette date). Le bouton
  « Ajouter une dépense » est un bouton corail pleine largeur en haut de
  l'onglet.
  **Total des dépenses** (2026-10-21) : carte juste sous le titre « Dépenses », un montant par devise
  (calculé côté client d'après `expenses`, sans conversion), avec le nombre de dépenses ; se met à jour
  à chaque ajout ou suppression. Chaque dépense affiche sa **date d'ajout** (`Expense.createdAt`, « 21 oct. », l'année si
  ce n'est pas l'année en cours) devant « payé par @… » : rien à saisir.
- **Expense** : description, amount, paidById, planId — réparti à parts
  égales entre les membres listés dans `splitWith` (**ExpenseShare**,
  sélectionnés à la création, pas forcément tous les membres du Plan).
  Les dépenses créées avant cette fonctionnalité (2026-08-23) ont
  `splitWith` vide : `computeBalances` retombe alors sur tous les membres
  du Plan pour rester rétrocompatible.
  **Toute requête qui calcule des soldes doit charger `splitWith`** : le
  champ est obligatoire dans la signature de `computeBalances` /
  `computeByCurrency` depuis le 2026-10-01, après un bug où l'email de
  résumé de fin de Plan (`reminders.ts`) ne le chargeait pas et partageait
  chaque dépense entre tous les membres.
- **ExpenseShare** : userId+expenseId (clé composite), les participants
  d'une dépense précise
- **Reimbursement** : amount, fromUserId, toUserId, planId — enregistre un
  remboursement réel qui vient compenser les soldes calculés
- **Ride** / **RidePassenger** / **RideRequest** (covoiturage, 2026-09-27,
  trajet **aller** uniquement — le retour se précise dans `note`) : un
  conducteur propose un trajet (departure texte libre, departureAt?, seats
  1-8, note?), unique par (planId, driverId). `RidePassenger.planId` est
  volontairement dupliqué pour que la base garantisse un seul trajet par
  passager et par Plan (unique planId+userId). `RideRequest` = « Je cherche
  une place » (fromLocation), une par membre et par Plan. Un conducteur
  n'est jamais passager ni demandeur (nettoyé à la création du trajet) ;
  monter dans un trajet supprime sa demande et bascule depuis un éventuel
  autre trajet. Passer « Absent(e) » (`plans.ts` PUT /:id/rsvp) appelle
  `removeUserFromRides` (`lib/rides.ts`) : trajet supprimé si conducteur,
  place libérée si passager, demande retirée. UI : `CarpoolSection.tsx`
  dans l'onglet **Trajets** du Plan. Pour garder 6 onglets (la barre
  déborde déjà sur mobile), l'onglet Historique a été retiré : l'historique
  des modifications s'ouvre maintenant dans une modale depuis les actions
  du Plan (icône sur desktop, menu ⋮ sur mobile).
  **Covoiturage à plusieurs** (2026-12-01, demande de l'utilisateur : familles avec enfants ; `lib/rideSeats.ts` testé, migration
  `20261209100000_ride_seats`) : `RidePassenger.seats` / `RideRequest.seats` = places prises / cherchées, **la personne comprise** (1 par défaut).
  Une voiture est pleine quand la **somme** des places atteint `Ride.seats` (`takenSeats`, vérifié dans la transaction de POST `/:rideId/join
  {seats}`) ; déjà à bord, le même appel change son nombre (conducteur prévenu) ; le conducteur ne descend pas sous les places prises.
  POST `/plan/:planId/request {seats}`. Sans `seats` (apps ≤ 1.0.63) : 1. Client (`CarpoolSection`) : compteur « Nous sommes » (demande, monter)
  qui part de `PlanMember.partySize` (rubrique Membres), « Places pour nous » à bord, « @julie +2 » ; « En bref » donne `seats`. Les apps
  installées comptent encore un passager = une place pour l'affichage.
- **En transports publics** (2026-10-12, `lib/transit.ts` testé, `routes/transit.ts` monté dans le routeur des Plans,
  `components/plans/TransitSection.tsx` sous le covoiturage dans l'onglet **Trajets**, soumis à la fonction `trajets`,
  migration `20261014100000_transit`) : horaires de **tous les transports publics suisses** (CFF, bus et trams TPG…) via
  l'API officielle **OJP 2.0** d'**opentransportdata.swiss** (Suisse ; POST XML sur `/ojp20`, lu avec fast-xml-parser :
  `parseStops` / `parseConnections`, testés), appelée **par le serveur seulement** avec la clé **`OJP_API_KEY`**
  (`/etc/evly/app.env`, compte opentransportdata.swiss de l'utilisateur, application « Evly » ; sans clé en local, la
  rubrique répond « horaires indisponibles »), cache 5 min. **Chaque participant choisit
  SON départ et SON arrivée** (table **TransitChoice**, **jamais renvoyée aux autres** : un trajet n'est visible que s'il est proposé ; liste de suggestions :
  **arrêt, adresse ou lieu** — depuis le 2026-10-12, recherche OJP `stop` + `address` + `poi` ; une adresse ou un lieu est gardé par
  ses coordonnées, id `geo:lon,lat`, envoyé à OJP en `GeoPosition` par `placeRef`, OJP ajoute la marche jusqu'à l'arrêt ; un voyage
  proposé ne garde pas la marche du début, `sharedLegs`, pour ne pas montrer l'adresse de la personne) ; au toucher du champ d'arrivée, arrêts suggérés depuis le
  lieu du Plan ; départ mémorisé **seulement si la personne coche** (table **TransitHome**) ; depuis le 2026-10-15, il est **repris tout seul** dans un
  Plan où elle n'a pas encore de départ (`load` de `TransitSection`, une fois par ouverture). Correspondances pour
  arriver 10 min avant le début (`ARRIVE_EARLY_MS`, les 3 dernières à l'heure ; prochains départs si le Plan a commencé) et
  **dernier retour** de la nuit (dernier départ avant 5 h, bus de nuit compris, `fetchLastConnection`). **« On voyage
  ensemble »** : **TransitGroup** (copie figée : lignes « Tram 15 › Bus 11 », départ, quai, rendez-vous, **étapes** `legs` — montée, descente, quai, heures et marche de chaque ligne, nettoyées par `sanitizeLegs`, affichées sur la carte du voyage ; « Détail du trajet » dépliable sur chaque correspondance et le dernier retour) + **TransitGroupMember**
  (un voyage par personne et par Plan) ; proposer = `plan_activity` `transit_proposed`, rejoindre = notification `transit` au
  proposant, **rappel 30 min avant** (`sendTransitReminders`, toutes les 5 min, type `transit_reminder` exempté du mode
  silencieux). « Je passe », exclusion (`removeUserFromRides`) et départ du Cercle (`removeFromGamesInCircle`) retirent des
  voyages ; un voyage vide disparaît. Démo : « Vacances au Tessin » (voyage proposé par Pierre) et « Concert au bord du lac » (dernier bus de nuit), correspondances fictives écrites par `seed.js` (`transitPlans`), arrêts et voyages simulés dans `lib/demo.ts`. Prestataire dans la politique de confidentialité
  (version du 12 octobre 2026).
- **Fiche d'un Plan sur téléphone** (2026-10-05, `PlanDetail`, `useIsPhone` < 768 px) : plus
  d'onglets. **Page principale** = en-tête du Plan + une carte par rubrique (Chat en premier sur
  toute la largeur, point orange « nouveau » seulement, pas de résumé — choix de l'utilisateur) ;
  toucher une carte ouvre la rubrique en plein écran avec un en-tête compact « ← titre du Plan /
  rubrique ». Retour à la page principale : flèche, bouton retour Android (DashboardPage émet
  d'abord `evly-back-plan`, que PlanDetail annule s'il ferme une rubrique) ou glissement depuis le
  bord gauche. Un Plan s'ouvre toujours sur sa page principale, sauf rubrique demandée (`openTab` :
  cloche, notification de message ou de mention → chat, push `?planId=…&tab=chat`). Rien n'est
  marqué « vu » sur la page principale (`activeTab` null). Grand écran : onglets inchangés.
  **Sélection** (2026-11-04) : sur téléphone (`narrow` de DashboardPage, < 768 px), aucune carte de Cercle, de Plan, de sondage ni la
  Discussion n'est affichée « sélectionnée » (le contour restait après le retour) ; sur grand écran, toucher à nouveau le Plan ouvert dans
  une liste le referme (`togglePlanFromList`), de même pour le Cercle ouvert dans la liste des Cercles (`toggleCircleFromList`, ferme aussi
  le Plan, le sondage ou la Discussion ouverts).
  **Plein écran** (2026-10-15, grand écran et tablette) : bouton ⤢ de l'en-tête du Plan (`expanded` / `onToggleExpand`) qui
  masque les colonnes des Cercles et des Plans (`planExpanded` dans DashboardPage, pour projeter un Plan) ; refermé avec le Plan.
  **Barre d'actions** (même date) fixée en bas de la page principale uniquement (pas dans une
  rubrique), nettement séparée des cartes (fond blanc, trait et ombre vers le haut, boutons
  corail) : Inviter · Photos (seulement si le Plan a des photos, ZIP via `lib/planPhotos.ts`,
  partagé avec InfosTab) · Agenda (.ics) · Story. Sur téléphone, ces trois entrées ne sont plus
  dans le menu ⋮ (toujours là sur tablette, où la barre n'existe pas).
- **Mode annonce** (2026-10-13, pour les professionnels : soirée, spectacle, cours…) : case « Mode annonce » de `FeaturesField`
  (prop `annonce`, **catégorie Organiser, sous l'Assemblée** depuis le 2026-10-18) dans la création / modification = toutes les fonctions décochées **sauf « Photos et fichiers »** (`ANNONCE_DISABLED`, depuis le
  2026-10-14) + **`Plan.membersVisibility` = `managers`** (migration
  `20261016100000_members_visibility`, réglage « Qui voit les participants » dans Règles, `lib/memberPrivacy.ts` testé).
  Liste réservée : les personnes qui ne sont ni créatrices du Plan ni gestionnaires de son Cercle ne reçoivent **que leur
  propre réponse** (`maskMembers` / `forViewer` sur GET /plans/:id, PUT, join, vote-delete, GET /plans, GET
  /circles/:id/plans), `participantCount` seulement si le Plan est limité (« X / Y places »), liste d'attente anonymisée
  (positions gardées), sondages anonymes ; pas de rubrique Membres, pas de compteurs (carte, fiche, « En bref » → `counts:
  null` + `places`, aperçu `/invitation` et image de partage sans nombre, story sans participants) ; notifications
  « @x a rejoint » seulement au créateur et aux organisateurs. **Photos et fichiers décochés** : le créateur et les
  organisateurs du Cercle en ajoutent / suppriment quand même (`canManageFiles` de GET /plans/:id, attachments.ts) ; dans
  Infos, photos **en grand en haut (affiche)** + « Documents ». Récap PDF déjà réservé. Fiche du guide « Mode annonce ».
- **« Y aller avec un Cercle »** (2026-10-18, `lib/planSource.ts` testé, migration `20261021100000_plan_source`) : depuis un Plan en
  Mode annonce (`membersVisibility` = `managers`), un membre crée un Plan **dans un de ses Cercles** pour y aller avec ses amis
  (bouton sous les réponses, `GoWithCircleModal` → `CreatePlanModal` pré-rempli via `fromEvent` : titre « … – on y va ? », début, fin,
  lieu ; ni répétition ni Plan pour plusieurs Cercles). Pas d'événements publics : les deux Plans restent séparés. Serveur :
  `sourcePlanId` (SetNull) + `sourceTitle` (copie pour « l'événement n'existe plus ») sur le Plan des amis, vérifiés par
  `checkSourcePlan` (accès à l'événement, `canProposeToCircles`, Cercle cible ≠ Cercles de l'événement) dans `createPlanInCircle`.
  Réglage **`Plan.allowCirclePlans`** (défaut vrai, Règles, affiché seulement si la liste est réservée, `CirclePlansField`) : coupé, plus de
  bouton ni de lien d'inscription. GET /plans/:id renvoie `canGoWithCircle` (jamais pour un invité externe) et `source`
  (`sourceCardFor` : titre, dates, lieu, `ended`, jeton du lien d'invitation de l'événement — créé au besoin — ou `gone`), affiché par
  `SourceEventCard` dans l'en-tête : « S'inscrire à l'événement » ouvre `/invitation?token=…` (chacun s'inscrit, places respectées),
  rien du Cercle d'origine. Fiche du guide « Y aller avec un Cercle ». Pas dans la démo.
- **Affiche d'un Plan** (2026-10-14, le flyer d'une soirée…) : une seule image par Plan, en grand **tout en haut de l'onglet
  Infos** (`PosterSection` de `InfosTab`), tous les Plans. Envoyée par POST `/attachments/plans/:id?via=affiche` : créateur du
  Plan et gestionnaires du Cercle seulement, images seulement, que « Photos et fichiers » soit coché ou non ; le serveur la
  nomme `affiche-…` et supprime l'ancienne (fichier compris). Exclue de la galerie d'Infos (comptée dans le ZIP et « En bref »).
- **Plan pour plusieurs Cercles** (2026-10-13, demandé pour une école de danse) : table **PlanCircle** (planId + circleId,
  migration `20261015100000_plan_circles`) = Cercles **en plus** de `Plan.circleId`. Choisis **à la création seulement**
  (`extraCircleIds` de POST /circles/:id/plans, `parseExtraCircles` dans `circles.ts`) par une personne **créatrice ou
  organisatrice de chacun** (et du Cercle du Plan), jamais un Cercle personnel ; PUT /plans/:id ne les change pas. Assemblée
  refusée (ses votants = un seul Cercle). Accès : `getPlanAccess` (membre de l'un des Cercles), `visiblePlansWhere`,
  `plansOfCircleWhere` (liste d'un Cercle), `planCircleIds`, `guestIdsAmong` / `validateExclusions` acceptent plusieurs Cercles.
  Carte du Cercle (nombre de Plans, prochain Plan, pastille) et « Tous mes plans » (affiché sous le Cercle de la personne)
  les comptent ; `circles` renvoyé par GET /circles/:id/plans, GET /plans et GET /plans/:id (jamais à un invité externe).
  Notification « Nouveau Plan » aux membres de chaque Cercle, une seule fois par personne ; temps réel vers tous les Cercles
  (`extraCircleIds` du WriteTarget). Quitter un Cercle ne fait sortir que des Plans qu'on ne voit plus par un autre Cercle
  (`removeFromGamesInPlans`). Répétitions : mêmes Cercles tant que le créateur en reste gestionnaire. Gestionnaires d'un tel
  Plan (jeux, planning, récap…) = ceux du Cercle du Plan. Client : case dans la ligne « Participants » de la création
  (`otherManagedCircles`, passé par DashboardPage → PlanList), étiquette « N Cercles » (`PlanCard`, `PlanDetail`) et
  **avertissement avant de rejoindre** (`withMultiWarning` dans `PlanDetail` : rejoindre ou liste d'attente, si pas encore
  membre). Ouvrir un tel Plan garde le Cercle depuis lequel on le touche (`handleSelectPlan` de DashboardPage : Cercle
  ouvert s'il en fait partie, sinon `plan.circle`, sinon un de ses Cercles dont on est membre) ; « Inviter » utilise ce Cercle. Fiche du guide « Plan pour plusieurs Cercles ».
- **Invités externes et Plans surprise** (2026-09-27) — règles d'accès
  centralisées dans `server/src/lib/planAccess.ts` (`getPlanAccess`,
  `visiblePlansWhere`, `guestIdsAmong`, `validateExclusions`) : **toute
  nouvelle route qui touche un Plan doit passer par `getPlanAccess`**
  plutôt que de vérifier l'appartenance au Cercle à la main.
  - **Invité externe** = `PlanMember` sans `CircleMember`. Il arrive via un
    lien `/invitation?token=…` (**PlanGuestLink** : un jeton réutilisable
    par Plan, table séparée pour que le jeton ne remonte jamais avec les
    champs du Plan ; régénérable par le créateur). Il voit tout le Plan
    mais rien du Cercle : ni nom (`circle: null` + `isGuest` dans GET
    /plans, groupe « Invitations » côté client), ni code, ni autres Plans,
    ni membres du Cercle. Pas de présence en ligne pour lui (les rooms de
    présence sont par Cercle). Il n'a aucun Cercle : le client ne doit pas
    supposer qu'un utilisateur a au moins un Cercle (cf. `circlesLoaded`
    dans DashboardPage).
  - **« Qui voit ce Plan ? »** (2026-10-24, `VisibilityField`, `lib/planAccess.ts` : `exclusionsFor`, `hideReservedPlans`,
    `hideReservedList`, migration `20261028100000_plan_visibility`) : `Plan.visibility` = `hidden` (« Cacher à… », les exclusions
    ci-dessous) ou `reserved` (« Réservé à… » : l'app envoie `allowedUserIds`, le serveur **exclut tous les autres membres** du ou des
    Cercles, et **toute personne qui rejoint un de ces Cercles ensuite** — `hideReservedPlans` dans les trois entrées : demande
    acceptée, entrée libre, invitation acceptée ; **à appeler pour toute nouvelle façon d'entrer dans un Cercle**). En `reserved`, la
    liste des exclus n'est envoyée qu'au créateur du Plan (bandeau « Plan réservé »). `Plan.surprise` / `CirclePoll.surprise` (vrai
    par défaut : anciens Plans et anciennes apps) : bandeau « Chut » sinon « Caché à… ». Une ancienne app qui n'envoie que
    `excludedUserIds` garde le mode du Plan. Limite : en « Modifier », un Plan réservé pour plusieurs Cercles ne propose que les membres
    du Cercle principal.
  - **Règles d'un Plan** (2026-10-24, migration `20261029100000_plan_rules`) : `Plan.filesMode` = `all` / `managers` (« Qui ajoute des
    photos et fichiers » : en `managers`, seuls le créateur du Plan et les organisateurs du Cercle envoient des fichiers, photos et vocaux
    du chat compris — `routes/attachments.ts` ; Mode annonce = `managers`). `Plan.guestInviteMode` = `all` / `managers` / `none` (« Qui
    invite des personnes extérieures », `lib/planInvites.ts` : `canInviteGuests`, appliqué au lien `/invitation` et aux invitations par
    email / SMS `guest` ; **par défaut `all` dans un Cercle en entrée libre, `managers` sinon** ; un Plan « Réservé à… » ne s'ouvre à
    l'extérieur que par l'organisation ; règle durcie = `PlanGuestLink` supprimé). Le Mode annonce, Découvrir et « Y aller avec un
    Cercle » créent leur lien côté serveur (inscriptions), sans passer par cette règle. GET /plans/:id renvoie `canInviteGuests`.
  - **Retirer quelqu'un** : d'un Plan (DELETE `/plans/:id/members/:userId`, créateur du Plan et organisateurs du Cercle) =
    `PlanExclusion.removed = true` (bloqué comme une exclusion, y compris le retour par le lien, **jamais affiché** comme « Caché à… »,
    gardé quand on modifie « Cacher à… », pas recopié dans les répétitions ; pas encore de « Réintégrer »), notification `plan_gone` ;
    d'un Cercle (DELETE `/circles/:id/members/:userId`, créateur pour tous, organisateur pour les simples membres) = `detachFromCircle`
    (comme un départ), sans notification (les anciennes apps plantent sur un type inconnu : **ne jamais ajouter de type de notification
    sans que `NotificationToast` ignore les types inconnus**).
  - **Plan surprise** = lignes **PlanExclusion** (membres du Cercle exclus,
    jamais le créateur). Pour un exclu, le Plan n'existe pas : 404 sur le
    détail et le lien d'invitation, et absent des listes, du compteur et de
    l'aperçu de la barre latérale, de la notif/email « Nouveau Plan » et du
    résumé hebdomadaire. Exclure après coup quelqu'un qui avait rejoint le
    Plan l'en retire (et de son covoiturage).
  - Parcours d'invitation : `GuestInvitePage` mémorise le jeton dans
    `localStorage` (`lib/pendingInvite.ts`) avant d'envoyer vers la
    connexion, pour y ramener l'utilisateur même après une inscription avec
    validation d'email. `AuthPage` respecte maintenant `?redirect=` (chemin
    interne uniquement) — ce qui répare aussi le retour après connexion des
    invitations aux Cercles (`/rejoindre`).
  - **Réponse sans compte** (2026-10-02, `lib/lightGuest.ts`) : sur
    `/invitation?token=…`, une personne non connectée voit le Plan (titre,
    date, lieu, description, nombre de participants ; les prénoms seulement
    après avoir répondu) et répond avec son **prénom** (in / peut-être / je
    passe) via les routes publiques **`/api/invite`** (`routes/invite.ts`).
    C'est un vrai `User` avec **`isLight = true`** (pseudo généré
    `prenom.invite` — le point est interdit dans les pseudos choisis), membre
    du Plan comme un invité externe : il compte dans les participants et
    déclenche les notifications d'arrivée/désistement. Son jeton (JWT
    `light: true`, gardé côté client dans `evly_light_token`, `lib/lightGuest.ts`)
    est **refusé par `requireAuth` et par le socket** : il ne peut rien faire
    d'autre que répondre. `/auth/login`, `/auth/google` reçoivent `lightToken` et
    transfèrent ses réponses au compte (`absorbLightUser`, parts de dépenses et
    remboursements compris) ; `/auth/register` avec `lightToken` transforme le
    même User en compte normal (`isLight` passe à false à la validation de
    l'email). « Retirer ma réponse » (DELETE) efface tout ; le cron horaire
    `deleteOrphanLightUsers` supprime les invités sans plus aucun Plan. Exclus de
    la liste des comptes de l'admin, comptés à part (`lightGuests`).
  - **Aperçu des liens d'invitation** (2026-10-02, `routes/share.ts`) :
    `client/vercel.json` renvoie `/invitation` vers `GET /api/share/invitation`
    (Railway), qui sert l'`index.html` du site (relu au plus 1×/min) avec les
    balises `og:*` du Plan et `noindex` ; `/apercu/<jeton>.png` → image
    1200×630 dessinée en SVG puis PNG (`lib/shareImage.ts`, `@resvg/resvg-js`,
    polices dans `server/assets/fonts`). **Ni lieu ni description dans
    l'aperçu** (gardé en cache par les messageries). Secours si le site est
    injoignable : redirection vers `/invitation-plan` (même page, sans
    aperçu). Balises génériques + `public/og-evly.png` dans `index.html`
    pour les autres liens evly.ch.
    **Liens d'un Cercle** (2026-10-16) : `/rejoindre?code=…&lang=xx` (langue de la personne qui invite, ajoutée
    par `InviteModal` et `routes/invitations.ts`) passe aussi par le serveur (`GET /api/share/rejoindre`, bloc
    `location = /rejoindre` ajouté **à la main** dans `/etc/nginx/sites-available/evly.conf` — deploy.sh ne touche
    pas à nginx) : aperçu générique traduit, sans nom de Cercle ; secours `/rejoindre-cercle`. Slogan de l'image
    générique : « Events Linked to You. / Tu as une invitation. » (2026-10-16) (`SHARE_TEXTS.slogan1|slogan2|tagline`), image
    `/og-evly.png?v=3` (français, régénérée avec `renderShareCard(null, 'fr')`) ou `/apercu/evly-de|it|en.png?v=3`.
    Changer le slogan → changer aussi le `?v=` (WhatsApp garde l'image par adresse).

**Récapitulatif PDF d'un Plan** (2026-10-05, `lib/planRecap.ts`, pdfkit + polices Inter / Fraunces de
`server/assets/fonts`) : titre (emoji retirés, absents des polices), Cercle, dates, lieu, organisateur, répétition,
description, informations importantes, participants par réponse (prénom + @pseudo, jamais nom de famille ni email),
liste d'attente, planning (inscrits, places manquantes, lignes de programme) et, s'il y a du contenu, « qui apporte
quoi », dépenses (soldes, virements, remboursements faits), votes, et depuis le 2026-10-11 : assemblée (résultat de
chaque point, totaux seulement ; le PV reste le document officiel), quiz (classement), équipes (composition,
classement ou tableau), Killer et mot piège **une fois la partie terminée**, Père Noël secret **après la
révélation**, cagnotte **détaillée** (montant et état de chacun : les destinataires gèrent la cagnotte). Depuis le 2026-10-29 : **Déroulé** (heures calculées, lieu,
responsables, matériel, remarques), **Tâches** par lot (état, en retard, responsables, échéance, « attend », remarque ; jamais les
commentaires) et **Idées** par thème (retenues, à creuser, autres, écartées ; votes, « tâche créée »). Chaque
rubrique de jeu seulement si sa fonction est active. **Jamais le chat ni rien de ce que l'app cache encore.** **Réservé au créateur du Plan et aux gestionnaires du Cercle**
(`canDownloadRecap` ; GET /plans/:id renvoie `canRecap`). GET /plans/:id/recap (PDF) ; client
`lib/planRecap.ts` (`saveFile` : téléchargement sur le site, menu de partage dans les apps). Boutons :
« Récap » de la barre d'actions (téléphone), icône de l'en-tête (grand écran), menu ⋮ (tablette),
lien dans la bulle ⏳. Option de compte **`User.recapEmailEnabled`** (désactivée par défaut,
« Récapitulatif avant suppression » dans `NotificationSettingsModal`) : `deleteExpiredPlans` appelle
`sendRecapBeforeDeletion` avant de supprimer (PDF en pièce jointe Resend ; destinataires : créateur du Plan + gestionnaires du Cercle **qui participent au Plan** — « Je suis in » / « Peut-être », depuis le 2026-10-22 : ni liste d'attente, ni « Je passe », ni exclus d'un Plan surprise), sans tenir compte du
canal de notification ni du mode silencieux (choix explicite). Mentionné dans la politique de
confidentialité. **pdfkit : écrire sous la marge du bas ajoute une page** (pied de page : marge
remise à 0 le temps de l'écrire). **Emoji retirés de tout texte des PDF** (2026-10-30, `stripEmojiFromPdf` de `lib/pdfText.ts`,
appliqué au récapitulatif, au PV et à la feuille de route : les polices n'en ont pas, ils s'affichaient en carré vide).

**Panneau admin** (`AdminPage`, refait le 2026-10-24) : page principale = vue d'ensemble (chiffres) + un bouton par partie
(`SECTIONS` : Membres, Signalements, Suggestions, Découvrir, Statistiques, Stockage) avec le nombre d'éléments à traiter ; chaque partie
s'ouvre sur sa page (`?s=<partie>`, retour du navigateur). Tout nouveau panneau admin s'ajoute dans une partie.

**Suivi du stockage** (2026-10-15, `lib/storageStats.ts`, GET `/admin/storage`, `components/admin/StoragePanel.tsx`) : panneau admin
« Stockage » — taille de la base (`pg_database_size`), des fichiers (`du` sur `STORAGE_DIR`, dont `photos/`), des sauvegardes locales
(`BACKUP_DIR`, défaut `/srv/evly/backups`) et disque du serveur (`statfs`, barre orange dès 70 %, rouge dès 85 %). Calculé seulement
à l'ouverture du panneau. **Pas de vidéos dans les chats** (décision du 2026-10-15 : poids, recodage trop lourd pour le serveur) —
à revoir si les utilisateurs le demandent (clips courts recodés).

**Fin d'un Plan : 24 h de lecture seule** (2026-10-15, `lib/planLifecycle.ts` testé, miroir client `lib/planEnd.ts`) : à sa date de
fin, un Plan passe **« Terminé »** et reste visible `PLAN_GRACE_MS` = 24 h, **en lecture seule**, puis `deleteExpiredPlans` le supprime
(`endDate < visibleSince()`). Lecture seule = middleware `lockEndedPlans` sur les routeurs plans (`planRouterLock`), attachments et
rides (409 `PLAN_ENDED_ERROR`, traduit) + socket (envoi, modification, réactions du chat). **Exceptions** : PUT /plans/:id (repousser la
date de fin, ce qui réactive le Plan et remet `Plan.deletionNoticeSentAt` à null), DELETE, vote-delete, seen ; les GET (photos, PV,
récap) restent possibles. Listes (GET /plans, GET /circles/:id/plans) : Plans terminés compris, **en bas** (`endedLast`), étiquette
« Terminé » grisée ; le « prochain évènement » du Cercle les ignore. Fiche : bandeau ambre (date de suppression, « repousse la date de fin
dans Modifier » pour qui peut modifier), réponses et « Inviter » masqués, chat fermé ; bulle ⏳ : fin puis suppression. **Notification
`plan_deleting` 4 h avant la suppression** aux « Je suis in » (comptes), app + push, exemptée du mode silencieux (`sendDeletionNotices`,
toutes les 15 min, gated, anti-doublon `Plan.deletionNoticeSentAt`, migration `20261019100000_plan_grace`). Guide, conditions
d'utilisation et politique de confidentialité disent « supprimé 24 h après la date de fin ».

Suppression des Plans expirés (`lib/reminders.ts` `deleteExpiredPlans`,
appelée par le cron dans `index.ts`) : si un Plan expiré a des dépenses,
un email de résumé (dépenses + virements suggérés pour équilibrer les
comptes) est envoyé à tous les membres avant suppression — sinon cette
info disparaîtrait avec le Plan (cascade sur Expense/Reimbursement).

## API (`server/src/routes`)

- **auth.ts** : /needs-setup, /setup, /register, /verify-email,
  /resend-verification, /login, /google, /forgot-password, /reset-password,
  /me, /change-password, /add-email, /profile (PUT prénom/nom),
  /delete-account (POST, mot de passe requis ou « SUPPRIMER » pour un compte
  Google ; refusé pour le dernier admin, sinon /setup redeviendrait ouvert),
  /accept-terms,
  /notification-settings (PUT, toggle weeklyDigestEnabled).
  Rate limité : login/register/google (loginLimiter/registerLimiter),
  resend-verification/forgot-password (emailActionLimiter).
- **circles.ts** : CRUD cercles (+ color à la création), /join (crée une
  CircleJoinRequest, n'ajoute plus directement le membre — voir modèle de
  données), /:id/join-requests/:requestId/vote (POST, toggle, accepte le
  membre au seuil — pas de route de refus, voir modèle de données),
  /:id/plans (list+create, avec maxParticipants),
  /:id/vote-delete, /:id/color (PUT, créateur uniquement), /:id/settings
  (PUT, créateur uniquement — paramètres avancés), DELETE
  /:id/join-requests/:requestId (refus, mode `creator` uniquement), /:id/leave
  (POST — un membre quitte de lui-même ; si c'est le créateur et qu'il
  reste d'autres membres, le rôle de créateur passe au membre le plus
  ancien ; si le créateur était seul, le Cercle est supprimé), /:id/polls
  (GET liste + POST créer un sondage de dates), /polls/options/:optionId/vote
  (POST, toggle, vote multiple), /polls/:pollId (DELETE, créateur du
  sondage uniquement), /polls/:pollId/convert (POST, créateur du sondage
  uniquement — transforme l'option gagnante en Plan et clôt le sondage)
- **plans.ts** : CRUD plans (+ maxParticipants), /:id/join (vérifie la
  capacité), /:id/rsvp, /:id/messages (top-level uniquement, parentId:null),
  /messages/:messageId/replies (fil), /:id/polls (+anonymous,
  /polls/:id/vote), /:id/items (+claim), /:id/vote-delete,
  /:id/expenses (GET liste+soldes, POST créer), /expenses/:id (DELETE),
  /:id/reimbursements (POST), /:id/ical (GET, export .ics),
  /:id/guest-link (POST, tout membre du Plan) + /:id/guest-link/reset
  (POST, créateur), /guest-invite/:token (GET aperçu) +
  /guest-invite/:token/accept (POST). PUT /:id accepte `excludedUserIds`
  (Plan surprise) ; le vote de sondage et le claim « qui apporte quoi »
  exigent désormais d'être membre du Plan (failles corrigées le 2026-09-27).
- **admin.ts** : /users, /users/:id/approve|reject, /users/:id/reset-password
  (envoie un lien de réinitialisation par email via `lib/passwordReset.ts`,
  partagé avec /forgot-password — ne fixe plus le mot de passe à « 123 »),
  DELETE /users/:id, /stats. La suppression d'un compte (par l'admin comme
  par l'utilisateur) passe par `lib/accountDeletion.ts` : Cercles et Plans
  créés **transférés** au membre le plus ancien (membre du Cercle préféré à
  un invité), supprimés seulement s'il n'y avait personne d'autre ; le reste
  part en cascade. Circle.creator/Plan.creator n'ont pas de onDelete : ne
  pas appeler `prisma.user.delete` directement.
- **rides.ts** (monté sur `/api/rides`) : GET/POST /plan/:planId (liste
  trajets+demandes / proposer), POST|DELETE /plan/:planId/request,
  PUT|DELETE /:rideId (conducteur uniquement, la suppression prévient les
  passagers), POST|DELETE /:rideId/join. Réservé aux membres du Plan, et
  aux non-absents pour les actions.
- **attachments.ts** : upload (200 Mo cumulés max par Plan depuis le 2026-11-21), /:id/download-token,
  /:id/download (proxy), DELETE, /plans/:planId/photos-token +
  /plans/:planId/photos/download (ZIP de toutes les photos du Plan, généré à
  la volée avec `archiver` — bouton "Télécharger toutes les photos" dans
  InfosTab, pour récupérer les souvenirs avant la suppression automatique).
  `archiver` est épinglé en v7 : la v8 est ESM-only, incompatible avec le
  build CommonJS du serveur.
  **Enregistrer les photos sans ZIP sur téléphone** (2026-12-01, demande de l'utilisateur, `lib/savePhotos.ts`,
  `components/ui/SavePhotosModal.tsx`) : « Télécharger toutes les photos » (Infos, barre d'actions, menu ⋯) et l'album souvenir
  deviennent **« Enregistrer dans mes photos »** sur téléphone. Apps : chaque photo va dans la galerie (`saveImage`, album « EvLY »
  sur Android), avec la progression. Site sur **Android** : téléchargées une par une (`downloadEach`, dossier « Download » que la galerie affiche ; Chrome demande une
  fois d'autoriser plusieurs téléchargements) — le menu de partage d'Android n'a souvent pas « Enregistrer » (retour de l'utilisateur).
  Site sur **iPhone** (`pointer: coarse` + `navigator.canShare` avec fichiers) : les photos sont
  préparées puis partagées par paquets de 30 (`SHARE_BATCH`), **un toucher par paquet** (le partage exige un geste). Ordinateur, ou
  téléphone qui ne sait pas partager : le ZIP comme avant, toujours proposé en secours. Liste des photos : GET
  `/attachments/plans/:planId/photos/list` (mêmes photos que le ZIP), lues par `/:id/view` avec le jeton photo du Plan ; album :
  `albumPhotoUrl`. Album au téléchargement coupé : seulement pour l'organisation (`canDownload`).
- **invitations.ts** : /status (twilioEnabled), /sms (Twilio), /email (Resend
  — toujours disponible, pas de flag "enabled" côté client contrairement au SMS)

La création d'un Plan (`circles.ts` POST /:id/plans) envoie, en plus de la
notification temps réel existante, un email à chaque membre du Cercle
(hors créateur) ayant un email vérifié.

`plans.ts` POST /:id/join envoie un email au créateur du Plan, mais
uniquement quand le Plan passe de 1 à 2 membres (créateur + premier
arrivant) — pas à chaque membre suivant, pour éviter le bruit.
Depuis le 2026-10-01, **chaque** arrivée (POST /:id/join, acceptation d'un
lien invité) et chaque désistement ou retour (PUT /:id/rsvp vers ou depuis
`out` ; rien entre `in` et `maybe`) notifie tous les autres participants du
Plan, hors ceux qui ont répondu « Je passe » (type `plan_member`, dans l'app
+ push, `lib/planNotifications.ts`).
**Activité dans un Plan** (2026-10-02) : chaque modification notifie aussi les
participants (type `plan_activity`, **push + app uniquement, jamais d'email**),
hors auteur, hors « Je passe » et hors personnes qui regardent le Plan (room
`plan:{id}`) : infos modifiées (PUT /:id), « qui apporte quoi » (ajout,
claim), sondage créé, dépense ajoutée/supprimée, remboursement, fichier ou
photo ajouté, covoiturage (trajet proposé/modifié/annulé, place cherchée —
monter/descendre reste une notification ciblée au conducteur). Déclenché par
`broadcastWrites` via le champ `activity` du WriteTarget (`lib/realtime.ts`) :
une nouvelle route d'écriture doit y déclarer son activité ; covoiturage via
`notifyRideActivity` dans `routes/rides.ts`. Pas de notification pour les
votes, réactions, « vu », demandes de suppression.
**Canal des notifications** (2026-10-02) : `User.notificationChannel` =
`push` (**défaut depuis le 2026-10-17**, comptes en `both` passés en `push` par la migration `20261020100000_notification_defaults` ;
**sans téléphone avec l'app, les emails partent en secours** : `wantsEmail(channel, userId)` consulte la liste en mémoire des comptes
qui ont un `PushToken`, `refreshPhoneUsers`, rechargée au démarrage, toutes les 10 min et à chaque enregistrement / retrait d'appareil —
**toujours passer l'id de la personne à `wantsEmail`**) / `both` / `email`, choisi dans `NotificationSettingsModal`
(PUT /auth/notification-settings, GET /api/push/devices pour le nombre de
téléphones). `lib/notificationPrefs.ts` (`wantsEmail`/`wantsPush`) : **tout
email de notification doit filtrer avec `wantsEmail`** (nouveau Plan,
mention, demande/acceptation d'adhésion, sondage, premier arrivant, rappel
24 h, rappel de sondage) ; `sendPush` ignore les comptes `email`. Toujours
envoyés : emails de compte (validation, mot de passe, changement d'adresse,
suppression), résumé des dépenses de fin de Plan, invitations ; le résumé
hebdomadaire garde son propre réglage. Les rappels (veille du Plan, fin de
sondage) partent aussi en push. Chaque email de notification se termine par
`notificationFooter()` (`lib/mailer.ts`, variante `'digest'` pour le résumé
hebdomadaire) : comment les désactiver + lien `/dashboard?reglages=notifications`,
qui ouvre la fenêtre Notifications (`CircleSidebar`). Depuis le 2026-10-05, le texte dit **où**
précisément : menu ☰ en bas de la liste des Cercles (à côté du pseudo) → « Notifications », et
la cloche 🔔 du mode silencieux ; variante `'simple'` sans la cloche (mentions, que le silence ne
coupe pas ; invitation et admission dans un Cercle).

**Plan annulé** (2026-10-13, `lib/planCancel.ts`, testé) : un Plan **à venir** supprimé à la main (créateur, vote,
« Annuler cette fois ») ou avec son Cercle prévient ses participants « Je suis in » et « Peut-être » (comptes, hors auteur) :
notification `plan_cancelled` (app + push, **jamais d'email**, **exemptée du mode silencieux**, sans `planId` — ouvre le
Cercle), aperçu « 🚫 Plan annulé par @x » / « supprimé par le vote des participants » / « Annulé cette fois-ci… » / « le
Cercle a été supprimé ». `prepareCancelNotice` lit les participants **avant** la suppression et renvoie l'envoi à faire
après. Rien pour la suppression automatique après la date de fin.

**Mode silencieux** (2026-10-05, `lib/mutes.ts`, `routes/mutes.ts` sur `/api/mutes`) : table
**NotificationMute** (userId + planId **ou** circleId, sans durée). Un Plan en silence, ou tout son
Cercle : **ni bulle dans l'app, ni push, ni email** — les points orange et la cloche (Plans avec du
nouveau) restent. Filtrage central dans `notifyUser` (`isMuted`, sauf `MUTE_EXEMPT_TYPES` :
**mentions**, invitation, admission, suggestions) et sur chaque email lié à un Plan / Cercle
(`withoutMuted` : nouveau Plan, sondage, demande d'adhésion, premier arrivant, rappel de sondage).
Rappel de la veille : gardé pour ceux qui ont répondu « Je suis in », coupé pour les « Peut-être ».
**Toute nouvelle notification ou email lié à un Plan / Cercle doit passer par ces filtres.** Client :
`contexts/MuteContext.tsx` (chargé par DashboardPage), cloche `MuteToggle` sur la **carte du Plan à
côté de la réponse** et à côté du titre de la fiche, cloche du Cercle dans l'en-tête de `PlanList`,
🔕 sur la pastille du Cercle, liste « En silence » (réactiver) dans `NotificationSettingsModal`.

**Photos de profil et de Cercle** (2026-10-14, `lib/photos.ts`, `routes/photos.ts` sur `/api/photos`, migration
`20261017100000_photos`) : `User.avatarKey` et `Circle.photoKey` = clé uuid d'un fichier de `STORAGE_DIR/photos`
(`<clé>.jpg` grande, `<clé>-s.jpg` miniature). Le client recadre (`PhotoCropper` : carré avec masque rond pour le profil,
2:1 pour le Cercle, glisser / pincer / curseur) ; le serveur refait l'image par **sharp** (512×512 et 160 ; 1200×600 et
480×240), ce qui **retire toutes les métadonnées (GPS)**. **Grande taille des photos de Cercle et de profil** (2026-11-15, demande de l'utilisateur : floues en grand) : le recadrage est envoyé à sa taille réelle (sans agrandissement, au plus 3200×1600 pour un Cercle, 1024×1024 pour un profil, `CROP_OUTPUT`) et le serveur garde aussi `<clé>-l.jpg` (`largePhotoFile`, qualité 88), servie par GET `/api/photos/<clé>-l.jpg` (taille normale pour les anciennes photos qui n'en ont pas) et utilisée **seulement par la visionneuse** (toucher la photo en tête de la liste des Plans, ou la photo d'une personne dans `PersonSheet`, `largePhotoUrl`) ; les cartes chargent `-s` ou la normale selon l'écran (`srcSet`). Image servie **sans connexion** (GET `/api/photos/<clé>.jpg`,
adresse impossible à deviner, cache 1 an `immutable`) : une nouvelle photo = une nouvelle clé, l'ancienne est effacée.
PUT/DELETE `/photos/me` ; PUT/DELETE `/photos/circles/:id` (créateur et organisateurs, `isCircleManager`, ligne `photo`
dans `CircleChangeLog`, `circle-updated`). GET `/photos/people` = `{ pseudo: clé }` des personnes avec qui on partage un
Cercle ou un Plan (et soi-même) → `contexts/PhotosContext.tsx` (monté dans DashboardPage, rechargé au plus toutes les
10 s) ; **`Avatar` affiche la photo d'après le pseudo** (`noPhoto` pour la lettre d'un Cercle), prop `person` = toucher
ouvre `PersonSheet` (grande photo, prénom, @pseudo, « Signaler la photo »). Avatars en 48 px (`xl`) dans la fenêtre
Membres du Cercle et la rubrique Membres du Plan ; photo du Cercle en bandeau en haut de sa carte (`CircleSidebar`) et
de la liste des Plans (`PlanList`, nom écrit dessus) ; section photo dans `ProfileModal`. Photo du Cercle choisie **à la création
(`CreateCircleModal`) ou dans les réglages** avec `CirclePhotoField` (`components/circles/CirclePhotoField.tsx`) : recadrée puis
**gardée en attente** et envoyée au clic sur « Créer » / « Enregistrer » (`applyCirclePhoto`), qui s'active donc dès que la photo
change ; les autres membres la voient et la signalent dans les réglages (`CirclePhotoView`).
**Carte du Cercle** (`CircleSidebar`, refaite le 2026-10-15) : en-tête 2:1 = la photo telle que cadrée, ou un dégradé de la couleur
du Cercle avec son initiale en Fraunces (taille en `cqw`) ; nom, membres, plans et sondages écrits dessus (**plus de pastille de couleur** depuis le 2026-10-17 : elle se confondait avec le point
de notification ; la couleur se choisit à la création et dans `CircleSettingsModal`, PUT /circles/:id/color) ;
fine ligne de couleur sous la photo ; cartes espacées de 16 px, ombre `shadow-md` ; sélection = contour corail (la carte reste blanche). Cartes des Plans (`PlanCard`) au même style : `rounded-2xl`, bordure
`slate-300`, `shadow-md`, 12 px entre elles, sélection = contour corail. Signalement : table **PhotoReport** (POST `/photos/reports`, email sans image à
info@evly.ch), admin `PhotoReportsPanel` (GET `/admin/photo-reports`, « Retirer la photo » / « Classer »). Effacées avec
le compte (`accountDeletion.ts`) et le Cercle (`purgeCircleFiles`). Démo : avatars dessinés (`public/demo/avatars`,
`client/scripts/demo-avatars.py`, clés `demo/…`), paul_r et max_g gardent leurs initiales. Politique de confidentialité
(version du 14 octobre 2026) et fiche « Photos de profil et de Cercle » du guide.

**Discussion du Cercle** (2026-10-15, `lib/circleChat.ts` testé, `routes/circleChat.ts` sur `/api/circle-chat`, migration
`20261018100000_circle_chat`, `components/circles/CircleChat.tsx`) : un chat par Cercle, **messages effacés après 7 jours**
(`deleteExpiredCircleMessages`, job horaire gated, photos comprises ; GET ne renvoie que les 7 derniers jours). `Circle.chatMode` =
`open` (tout le monde écrit) / `announce` (créateur et organisateurs écrivent, les autres réagissent) / `off` ; **défaut `off` en base
(Cercles existants et anciennes apps), `open` proposé à la création** (`ChatModeField` dans `CreateCircleModal`, paramètres avancés) ;
changé dans `CircleSettingsModal` (ligne `chatMode` de l'historique). Tables **CircleMessage** (chiffré comme `Message`, `imageKey` =
photo `lib/photos.ts` kind `chat`, proportions gardées) et **CircleMessageReaction** (16 réactions depuis le 2026-10-17, `ALLOWED_EMOJIS` du serveur = `QUICK_EMOJIS` de `CircleChat` ; panneau qui se referme d’un toucher à côté) ;
`CircleMember.chatSeenAt` (pastille). Temps réel : `circle-message` / `circle-message-updated` dans `circle:{id}` (avec le message :
la room ne contient que des membres). Modifier / supprimer : auteur 15 min ; **créateur et organisateurs suppriment tout message**.
Notifications discrètes : point orange (carte de la Discussion, carte du Cercle via `chatUnseen` de GET /circles, cloche : section
« Discussions », « Tout effacer » les marque lues) ; push **seulement pour les mentions** (`circle_mention`, exemptée du mode silencieux),
ou pour chaque message si `User.circleChatPush` (réglage « Discussions des Cercles : chaque message » de `NotificationSettingsModal`,
type `circle_message` ; **activé par défaut pour tous les comptes depuis le 2026-10-17**, même migration). Lien `?circleId=…&chat=1`. **« Faire un Plan »** sous un message ouvre `CreatePlanModal` (`suggestedTitle`).
Accès : carte « 💬 Discussion » en tête de `PlanList` (dernier message, `chatLast`) → panneau de droite (`chatCircleId` dans
DashboardPage, exclusif avec Plan et sondage). Signalement : `MessageReport` kind `circle` (admin : « Discussion du Cercle … »).
Démo : discussion de « Les copains » (ouverte) et de « Jeunesse de Montvert » (annonces), en mémoire (`chatOf` dans `lib/demo.ts`).
**Visionneuse des photos des chats** (2026-11-01, `components/chat/PhotoViewer.tsx`, commune au chat d'un Plan et à la discussion du
Cercle) : toutes les photos du chat dans l'ordre des messages (fil ouvert compris, `chatPhotos` de `PlanDetail`, prop `onViewPhoto` de
`ChatMessage` ; sans elle, la photo seule), compteur « 2 / 5 », glisser ou flèches (écran et clavier) pour changer de photo, zoom en
pinçant / double toucher / double clic / molette puis déplacement dans la photo, « Enregistrer » et « Supprimer la photo » (son auteur).
**« Enregistrer la photo »** (2026-10-17, `components/chat/SavePhotoButton.tsx`) dans la visionneuse des deux chats (Cercle et Plan) :
photos du téléphone dans les apps (`saveImage`, comme la story), téléchargement sur le site.
Fiche du guide « Discussion du Cercle », politique de confidentialité (version du 15 octobre 2026).

**Organisations** (2026-11-09, étape 1, pour les associations à plusieurs niveaux, `lib/organisations.ts` testé, `lib/orgPermissions.ts`, `lib/orgSync.ts`, `routes/organisations.ts` sur `/api/organisations`, migration `20261116100000_organisations`, client `components/organisations/`, `lib/organisations.ts`, dictionnaire `i18n/<langue>/org.ts`) : niveau **au-dessus des Cercles, activé à la main** (`User.canCreateOrganisation`, bouton « Autoriser Organisation » du panneau admin ; alors seulement « Créer une Organisation » dans « + Créer », assistant en 3 étapes, modèles Jeunesse / Club sportif / Chorale / Comité / Vierge, tous les noms modifiables). Tables **Organisation** (`unitLabel`, `teamLabel`), **OrganisationRole** (`kind` direction — un seul — / responsible / member, `permissions`), **OrganisationMember** (`isAdmin`, `isDirection`). Un Cercle y est rattaché par `Circle.organisationId` et `orgKind` : `unit` (groupe de travail de la direction, `orgExtraPermissions` ajoutés à ses membres), `team` (groupe de membres, `orgDefaultRoleId` donné à l'entrée), `auto` (**Cercle automatique** : `syncOrganisation` tient sa liste d'après `orgAutoDirection`, `orgAutoRoleIds`, `orgAutoCircleIds`). `CircleMember.orgRoleId` = rôle dans ce Cercle ; un rôle responsible / direction donne `role = organizer`, donc toutes les règles « gestionnaire » existantes. **Toute nouvelle façon d'entrer dans un Cercle doit appeler `afterCircleEntry` (et `afterCircleExit` en sortie)**, en plus de `hideReservedPlans`. Direction : POST `/:id/circles/:circleId/integrate` (sans code, `orgIntegrated`, Cercle mis en silence). **Un Cercle sans `organisationId` ne passe par aucune de ces règles.** Droits appliqués : `create_plan`, `create_poll` (`canCreatePlans` / `canCreatePolls`, GET /circles présente `planCreationMode` / `pollCreationMode` tels que la personne les vit, anciennes apps comprises), `write_plan_chat` (socket + `canWriteChat` de GET /plans/:id), `add_files`, `manage_shifts`, `invite_guests`, `see_money`, `manage_members`, `integrate_all` (`orgPlanAllows` : null = règles habituelles, y compris pour un invité extérieur). **Rôles des membres** : rôle prévu par l'équipe à l'entrée (`orgDefaultRoleId`), ou choisi en acceptant la demande (`roleForAcceptance`, `orgRoleId` de POST `/join-requests/:id/vote`, GET `/:id/circles/:circleId/assignable` ; rôle de responsable réservé au droit `manage_members`) ; demande d'adhésion : si tous les gestionnaires de l'équipe ont le Cercle en silence (cas de la direction), les administrateurs de l'Organisation sont prévenus quand même (`notifyUser` option `ignoreMute`) ; rôles ajoutés, renommés ou supprimés après la création (`RolesEditor` en bas de l'onglet Droits, POST / PUT / DELETE `/:id/roles…`, administrateurs ; suppression refusée si quelqu'un l'a ou si une équipe le donne à l'entrée) ; onglet Personnes (`PeopleTab`, `canManagePeople`) : Cercles et rôle de chaque personne, POST / DELETE `/:id/people/:userId/circles`. Discussion réglable par rôle et par Cercle (`orgDiscussionRoleIds`, `DiscussionRolesField` dans `CircleSettingsModal`). `ORG_MATRIX_ACTIONS` = droits proposés dans le tableau : **n'y ajouter qu'un droit réellement appliqué**. Liste des Cercles : bloc dépliable dès 2 Cercles de la même Organisation, ou pour la direction (`evly_org_open`) ; **ordre fixe** par défaut (`Organisation.fixedOrder`, `Circle.orgPosition`, `compareOrgCircles`, départ : unités, groupes automatiques, équipes), flèches ↑ ↓ pour les administrateurs dans la vue d'ensemble (PUT `/:id/order`, `/:id/circles-order`). **« Pour qui ? »** (étape 2, `components/organisations/AudienceField.tsx`, migration `20261117100000_organisation_audience`) : dans `CreatePlanModal` et `CreateCirclePollModal`, pour qui a `publish_multi` (rôle dans ce Cercle, direction ou unité) ; choix = Cercles + rôles visés dans les équipes. Si le choix sort du Cercle ouvert : POST `/organisations/:id/plans` ou `/polls`, `resolveAudience` (`lib/orgSync.ts`) vérifie et choisit le Cercle principal (un Cercle visé dont la personne est membre ; direction : elle y est intégrée), puis `createPlanInCircle` / `createCirclePoll` avec le 4ᵉ paramètre `org` (**jamais lu dans la requête**). Rôles visés = `Plan.orgRoleIds` / `CirclePoll.orgRoleIds` + exclusions (`visibility: reserved`), recalculées par `refreshOrgAudience` à chaque entrée, changement de rôle ou Cercle automatique ; une unité ou un Cercle automatique visés entrent entiers, la direction garde la vue. **Sondage pour plusieurs Cercles** : table **CirclePollCircle** ; `pollAudience` renvoie chaque personne une fois avec son `circleId` ; « pas encore répondu » du client reste limité au Cercle ouvert. Liste des participants réservée par défaut dès 2 Cercles ; ses gestionnaires sont ceux du Cercle principal. La direction entrée par « Intégrer » suit une Assemblée sans voter (`circleVoters`). **Durées de la Discussion en Organisation** : messages 3 mois (`ORG_CHAT_TTL_MS`), photos 1 mois (`ORG_CHAT_PHOTO_TTL_MS`, `CircleMessage.photoExpired`, migration `20261120100000_circle_message_photo_expired`), `chatSince(organisationId)` ; GET `/circle-chat/:id` renvoie les plus récents, `?before=` et `hasMore` (« Messages précédents »). Cercles ordinaires : 7 jours inchangés. **Annonces** (`AnnouncementModal`, mégaphone du bloc, droit `send_announcement`, POST `/organisations/:id/announcements`) : une copie `CircleMessage` par Cercle choisi, même `announcementId` (migration `20261119100000_organisation_announcements`, qui donne aussi le droit à la direction des Organisations existantes) ; pas de choix par rôle (tout le Cercle lit la Discussion) ; Discussions coupées ignorées et signalées ; une notification `circle_message` par personne, depuis le premier de ses Cercles hors silence, **sans passer outre le mode silencieux** ; modifier ou supprimer par l'auteur vaut partout (`applyToAnnouncement`), un organisateur du Cercle ne supprime que la copie de son Cercle. Reste : `edit_others`, `see_participants`, vue d'ensemble et résumé hebdomadaire de la direction, compte famille. Politique de confidentialité à jour (9 novembre 2026). Guide : groupe « Organisations (associations) », 5 fiches, à tenir à jour dans les 4 langues.

**Administrateurs et départs d'une Organisation** (2026-11-20, demande de l'utilisateur, `lib/orgAdmins.ts` testé, `routes/orgAdmins.ts`
monté sur `/api/organisations` **avant** le routeur principal, migration `20261206100000_organisation_admins`, client
`components/organisations/OrgAdminParts.tsx`, textes `org.admins`) : avant, seul le créateur était administrateur, à vie, et rien ne permettait
de quitter la direction (le groupe automatique de la direction remettait la personne aussitôt) ni l'Organisation. **Règles** : un administrateur
en **nomme** un autre seul (PUT `/:id/members/:userId/admin`, `OrganisationMember.adminSince`, autres administrateurs prévenus par l'app et par
email) ; chacun **se retire** (POST `/:id/admin/step-down`), jamais le dernier ; **retirer un autre administrateur** = demande
(**OrganisationAdminRemoval**, POST `/:id/admins/:userId/removal`, voix de la personne qui demande comptée) puis votes
(**OrganisationAdminRemovalVote**, POST `/:id/admin-removals/:id/vote`) : **majorité des autres administrateurs, au moins 2 voix**
(`removalThreshold`), **seuls votent ceux nommés depuis 7 jours** (`canVoteOnRemoval`), la personne visée ne vote pas et est prévenue (app +
email), demande effacée après 14 jours (`activeRemovals`). **Historique** **OrganisationAdminLog** (named, stepped_down, removal_requested,
removed, member_removed, left ; auteur vide = vote ou support, affiché « EvLY »), GET `/:id/admins` (administrateurs). **Quitter la direction**
soi-même : POST `/:id/direction/leave` (sort aussi des Cercles intégrés). **Retirer de l'Organisation** (administrateurs, jamais un autre
administrateur : vote d'abord) : DELETE `/:id/members/:userId` ; **quitter l'Organisation** : POST `/:id/leave` (pas le dernier administrateur)
— les deux par `removeFromOrganisation` : tous les Cercles de l'Organisation, création passée au membre le plus ancien (seul dans un Cercle qu'il a
créé : il le garde, donc sa place). **Quitter un Cercle automatique** où l'on serait remis : 409 `AUTO_CIRCLE` avec l'explication
(`keptInAutoCircle` de `lib/orgSync.ts`). Notification `org_admin` (titre = nom de l'Organisation dans `circleName`, sans `actorId` : passe même
si l'auteur est masqué, et le mode silencieux). Client : « Ma place dans l'Organisation » en bas de l'onglet Cercles de `OrganisationModal`,
actions par personne et bloc « Administrateurs » (règles, historique) dans l'onglet Personnes, « Quitter l'Organisation » dans le menu ⋯ d'un
Cercle (`LeaveOrganisationModal`), erreurs affichées dans `LeaveCircleModal`. **Recours d'EvLY** en cas de blocage (demande à info@evly.ch) :
`server/scripts/orgAdmin.ts list|add|remove` lancé sur le serveur. Fiche « Administrateurs, direction et départs » du guide, politique de
confidentialité du 20 novembre 2026.

**Matériel** (2026-11-13, demande de l'utilisateur, `lib/equipment.ts` testé, `routes/equipment.ts`, migration `20261127100000_equipment`,
`components/plans/EquipmentTab.tsx` et `EquipmentBookModal.tsx`, dictionnaire `i18n/<langue>/equipment.ts`) : **inventaire en quantités**
(**EquipmentItem** : nom, catégorie parmi `EQUIPMENT_CATEGORIES`, quantité, rangement, notes, état `ok|repair|out`, archivage) **commun à une
Organisation** (`organisationId`) ou propre à un Cercle simple (`circleId`, `inventoryScope` ; rien pour un Cercle personnel). Modifié par
l'**administration** ou le nouveau droit d'Organisation **`manage_equipment`** (donné à la direction des Organisations existantes par la migration,
dans `ORG_MATRIX_ACTIONS`), sinon par le créateur et les organisateurs du Cercle (`canManageEquipment`) ; vu par tous les membres. Fonction à activer
**`materiel`** (groupe « Préparer en équipe », type « Organisation ») : **EquipmentBooking** (quantité, période = celle du Plan par défaut,
`planPeriod`, modifiable) ; **conflit signalé, pas bloqué** (`availableFor`, `shortBy`, `findConflicts`) ; **tous les participants du Plan**
réservent, prennent (« Je le prends », `takenById` / `takenAt`) et rendent (« Rendu », `returnState` ok / damaged / missing : manquant = la
quantité de l'inventaire baisse, abîmé = l'objet passe « en réparation » ; « Annuler le retour » remet tout). **Les réservations survivent au
Plan** (`planId` SetNull, `planTitle`, `circleId` copiés) et la sortie / le retour passent par **`/api/equipment/bookings/:id/take|return|undo-return`**,
hors du routeur des Plans (lecture seule après la fin). Inventaire : GET / POST `/api/equipment/circle/:circleId[/items]`, PUT / DELETE
`/api/equipment/items/:id` (supprimé s'il n'a jamais servi, sinon archivé) ; « Où est le matériel ? » (`whereNow` : au rangement ou chez qui,
en retard, prochaines réservations, historique), filtre « Pas encore rendu », l'organisation enregistre un retour depuis l'inventaire. Menu ⋯ du
Cercle « Inventaire du matériel ». Rappel **dès 12 h après la fin** à la personne qui l'a (`sendEquipmentReminders`, horaire, gated, une fois,
`plan_activity` avec `tab: 'materiel'`). **Cockpit** : bloc « Matériel » (pas rendu, conflits, en réparation) et lignes dans le résumé du lundi.
Section `materiel` des pastilles. Fiche « Matériel » du guide, politique de confidentialité (13 novembre 2026).
**Outils du Cercle** (2026-11-14, demande de l'utilisateur, migration `20261128100000_circle_tools`) : `Circle.suppliersEnabled` /
`equipmentEnabled` affichent « Carnet des fournisseurs » / « Inventaire du matériel » dans le menu ⋯ du Cercle (`PlanList`). **Désactivés à
la création d'un Cercle ordinaire** (anciennes apps comprises), **activés dans une Organisation** ; case « Outils du Cercle »
(`CircleToolsField`) dans la création et les réglages (historique `CircleChangeLog`). Un Plan qui active « Fournisseurs » ou « Matériel » les
allume dans son Cercle (`enableCircleTools` de `lib/settings.ts`, création et PUT /plans/:id). La migration a activé les Cercles
d'Organisation et ceux qui s'en servaient déjà. Les fonctions des Plans ne dépendent pas de ces cases.
**Réservation du matériel avec dates de prise et de retour** (même date) : « Réserver du matériel » demande d'abord **Prise** et **Retour**
(proposés d'après la dernière réservation du Plan, sinon les dates du Plan), puis on coche plusieurs objets d'un coup, chacun avec sa quantité
et, au besoin, « Autres dates pour cet objet ». POST `/plans/:id/equipment/batch {startsAt, endsAt, items: [{itemId, quantity, startsAt?,
endsAt?}]}` (manques renvoyés dans `short`, en comptant la demande elle-même) ; GET `/plans/:id/equipment?from=&to=` calcule les disponibilités
sur ces dates. POST `/:id/equipment` (un objet) reste pour les apps ≤ 1.0.51. Les dates s'affichent sur chaque réservation. Pas dans la démo ni le
récapitulatif PDF. Pas fait : objets numérotés, location à des tiers.

**Cockpit des Organisations** (2026-11-13, versions 1 et 2 demandées ensemble, `lib/cockpit.ts` testé, `lib/cockpitDigest.ts`,
`components/organisations/CockpitView.tsx`, migration `20261126100000_cockpit_digest`) : réservé à la **direction et aux administrateurs**
(`canSeeCockpit`). GET `/organisations/:id/cockpit` (`buildCockpit`) : **À traiter** (demandes d'adhésion, équipes sans responsable, personnes
sans rôle dans une équipe — en nombre —, sondages qui se terminent dans 3 jours, Plans des 7 prochains jours où la moitié n'a pas répondu),
**Agenda 14 jours** (in avec accompagnants, ?, sans réponse, places, liste d'attente, postes à pourvoir, assemblée), **Équipes** (membres, nouveaux
sur 30 jours, Plans à venir, taux de réponse aux Plans à venir, dernière activité, pastille `teamStatus` ok / watch / quiet), **Annonces
récentes**, **Tâches en retard** (les paiements des fournisseurs y figuraient, **retirés le 2026-11-16** à la demande de l'utilisateur, du cockpit comme du résumé du lundi ; `suppliers` toujours `null` pour les apps installées). **Seulement les Plans
que la personne voit** (`visiblePlansWhere`) et des chiffres par équipe, jamais de suivi individuel (politique de confidentialité du
13 novembre 2026). Client : bouton « Cockpit » du bloc de l'Organisation (`onCockpit` de `CircleSidebar`, trois boutons icône au-dessus du
texte), vue pleine largeur comme Découvrir (`cockpitOrgId` de DashboardPage, lien `/dashboard?cockpit=<id>`), rechargée sur
`circle-updated` d'un de ses Cercles ; toucher une ligne ouvre le Plan (rubrique membres / taches / fournisseurs) ou le Cercle (sinon « Gérer
pour l'intégrer ») ; « Gérer » ouvre `OrganisationModal` sur l'onglet voulu (`initialTab`). **Résumé du lundi par email** dès 7 h (heure
suisse), job horaire gated `sendCockpitDigests`, textes `cockpit` de `i18n/emails`, rien si rien à signaler ; désactivable en bas du cockpit
(`OrganisationMember.cockpitDigest`, PUT `/organisations/:id/cockpit/digest`, anti-doublon `cockpitDigestSentAt`). Pas dans la démo.
Fiche « Cockpit de l’Organisation » du guide.

**Compteur de points** (2026-12-01, demande de l'utilisateur pour les soirées jeux de société ; `lib/scores.ts` testé, `routes/scores.ts`
monté dans le routeur des Plans, `components/plans/ScoresTab.tsx`, textes `games.scores`, migration `20261213100000_score_games`) : fonction **à
activer** `points` (groupe « Jouer », activée d'office par le type « Soirée jeux », proposée en premier dans ses jeux, onglet « Points »). Table
**ScoreGame** (une partie par jeu : `name`, `mode` `rounds` | `counter`, `direction` `high` | `low`, `target` = objectif ou limite, `players` et
`entries` en JSON, `scorerId`, `endedAt`). **Joueurs** : participants (« Je suis in » / « Peut-être », réponses sans compte en simple prénom), équipes
de la rubrique Équipes, ou prénoms ajoutés à la main ; 20 au plus. **Manches** : une saisie = les points de chaque joueur (négatifs permis), total
calculé, l'objectif / la limite atteint termine la partie (`targetReached`) ; corriger ou supprimer une manche (rouvre la partie si besoin).
**+ / −** : une saisie par toucher, « Annuler la dernière saisie ». **Seul le marqueur saisit** (la personne qui crée la partie, choix de
l'utilisateur) ; il ou l'organisation (créateur de l'événement, organisateurs du Cercle) **confient la saisie** (PUT `/plans/scores/:id/scorer`) ou
suppriment la partie. Terminer / reprendre, **Rejouer** (même réglages et joueurs), joueur ajouté en cours (« commencer au score du dernier »),
**Grand écran** (`FullscreenFrame`). **Fenêtre « Nouvelle partie » simplifiée** (même jour, demande de l'utilisateur : trop de types de jeu) : deux grands choix « Partie en manches » /
« Compteur rapide », nom du jeu avec suggestions (`KNOWN` : Skyjo, Uno, Belote, 6 qui prend — taper l'un d'eux règle « Qui gagne ? » et la fin), « Qui
gagne ? » (le plus / le moins de points), « Fin de partie à … points » (vide = sans limite) **pour les deux façons de compter** (le serveur termine aussi
un compteur rapide à l'objectif). **Compteur rapide** : toucher un score ouvre la saisie d'un nombre de points (+5 à +100, ou un nombre à ajouter ou
retirer), en plus des + / −.
**Classement de la soirée** (`eveningRanking`) : 3, 2, 1 points selon la place dans chaque partie terminée, même personne d'une partie à l'autre par
son compte, sinon son prénom. Temps réel par `plan-updated` (résolveur `scores` de `lib/realtime.ts`), consultation sans réseau (`CACHEABLE`),
récapitulatif PDF (classement de chaque partie et de la soirée). Pas de notification. Pas dans la démo. Fiche « Compteur de points » du guide. Pas
fait : feuilles détaillées (grille du Yams, donnes du Tarot).

**Plan mystère** (2026-11-02, `lib/mystery.ts` testé, `routes/mystery.ts` monté dans le routeur des Plans, `components/plans/MysteryTab.tsx`,
dictionnaire `i18n/<langue>/mystery.ts`, migration `20261113100000_plan_mystery`) : fonction à activer (`mystere`, Fêter et offrir) et type
**« Plan mystère »** de « Créer › Plan spécifique » (titre « Samedi, on sort. Point. », lieu « Lieu mystère », champs du vrai titre et du vrai
lieu envoyés par PUT `/plans/:id/mystery` juste après la création ; ouvre la rubrique Mystère). **Principe anti-fuite : tant que le mystère
dure, `Plan.title` et `Plan.location` sont les valeurs PUBLIQUES** (cartes, notifications, .ics, « En bref », récapitulatif, Découvrir n'ont
rien à cacher) ; le vrai titre et le vrai lieu sont dans **PlanMystery** (`realTitle`, `realLocation`, `revealAt` ≤ début du Plan, défaut
1 h avant, `accompliceIds`, `revealedAt`), renvoyés seulement par GET `/plans/:id/mystery` au **créateur du Plan** et aux complices qu'il choisit
(depuis le 2026-11-03, plus aux organisateurs du Cercle, demande de l'utilisateur ; lui seul prépare, modifie et dévoile le mystère) (`mysteryView` : jamais le texte d'un indice à venir ni les paris des autres avant le dévoilement). **Ne jamais
mettre le vrai titre ou le vrai lieu dans le Plan avant `revealMystery`**, qui les recopie dans le Plan (`publicTitle` / `publicLocation`
gardés), dévoile les indices restants, notifie et rafraîchit Découvrir. **PlanMysteryClue** (8 au plus, dévoilés à l'heure par
`mysteryTick`, toutes les 5 min, gated ; « Dévoiler maintenant ») ; **PlanMysteryGuess** (un pari par participant hors confidence, PUT /
DELETE `/plans/:id/mystery/guess`, montrés à tous au dévoilement). « Tout dévoiler maintenant » : POST `/plans/:id/mystery/reveal` ;
« Renoncer au mystère » : DELETE. Notifications `plan_activity` avec `tab: 'mystere'` (nouvel indice, mystère levé, complice ajouté) aux
participants sauf « Je passe ». Écran plein « Vous allez à… » une fois par appareil (`evly_mystery_seen_<planId>`). Pas dans la démo. Fiche
« Plan mystère » du guide.

**Capsule temporelle** (2026-11-02, `lib/capsule.ts` testé, `routes/capsules.ts` sur **`/api/capsules`** — hors du routeur des Plans,
pour rester utilisable une fois le Plan terminé ou supprimé —, migration `20261112100000_time_capsule`, `components/plans/CapsuleTab.tsx`,
dictionnaire `i18n/<langue>/capsule.ts`) : fonction **à activer** (`capsule`, catégorie Fêter et offrir). Le créateur du Plan (ou un
gestionnaire du Cercle) crée **une capsule par Plan** et choisit l'ouverture (**« Dans 1 an » = un an après le début du Plan, `oneYearAfter`, ou une date dans l'année** —
au moins un jour après la fin des dépôts, au plus un an après, `parseOpenAt` ; demande de l'utilisateur : pas plus d'un an). Dépôts (mot 1 000 caractères **chiffré**, photo refaite par sharp 1600 px sans métadonnées,
message vocal converti en MP3 par ffmpeg, 2 min ; 10 par personne ; **limites contre les abus** du 2026-11-03 : 100 Mo par capsule, 15 Mo par personne, **5 capsules en cours par Cercle** et **10 par
créateur** (une capsule effacée libère sa place), 20 dépôts par heure et par personne, plus de photo ni de vocal si le disque dépasse 85 % —
`diskTooFull` ; place restante et « 3 / 5 capsules en cours dans ce Cercle » affichées ; panneau admin « Stockage » : taille et nombre de capsules) **pendant le Plan et jusqu'à 7 jours après sa fin**
(`depositDeadline`) par les participants (sauf « Je passe », comptes seulement) ; chacun ne voit et ne retire que les siens. Tables
**TimeCapsule** (`circleId` Cascade, `planId` SetNull = **survit au Plan**, titre recopié, `audienceIds`, `sealedAt`, `reminderSentAt`,
`openedAt`) et **CapsuleDeposit** (fichiers dans `STORAGE_DIR/capsules/<capsuleId>/`). Participants prévenus à la création (`notifyCreated`). Tâche horaire `capsuleTick` (gated) :
`audienceIds` recalculé tant que le Plan existe (il disparaît 24 h après sa fin, les dépôts durent 7 jours : on entre alors par la
colonne du Cercle), rappel « Dernier jour pour déposer » aux personnes sans dépôt (`depositReminderSentAt`), scellage **automatique** à
la fin des dépôts ou plus tôt par « Sceller maintenant » du créateur (POST `/capsules/:id/seal`, `sealCapsule`, fige `audienceIds`), rappel 7 jours avant, ouverture, **effacement 30 jours
après l'ouverture** (fichiers puis lignes). Notifications type `capsule` (app + push) → `/dashboard?circleId=…&capsule=<id>`. Fichiers
par GET `/capsules/files/:depositId?t=` (jeton `purpose: 'capsule'`, avant l'ouverture seulement pour son auteur). **Qui la voit** : les participants du Plan (sauf « Je passe »), la personne qui l'a créée et celles qui ont déposé — pas tout le
Cercle ; liste figée au scellage, et gardée même après un départ du Cercle. GET `/capsules/mine` (toutes mes capsules) → section en tête
de « Tous mes plans » (`MyCapsules`), pour un invité extérieur au Cercle ou une personne qui l'a quitté ; notification → `/dashboard?capsule=<id>`
(fenêtre `CapsuleModal` de DashboardPage, type `capsule` connu de `NotificationToast`). Client : rubrique
« Capsule » du Plan et section « Capsules temporelles » de la colonne du Cercle (`CircleCapsules` dans `PlanList` ; **repliée par défaut** depuis le 2026-11-14, un toucher sur le titre l'ouvre, mémorisé sur l'appareil `evly_capsules_open`, nombre de capsules et « N ouverte ! » sur le titre, même chose dans « Tous mes plans » ; fenêtre, ouverture
en diaporama plein écran — portail sur `body` —, « On se retrouve ? » → `CreatePlanModal` avec `suggestedTitle`). Suppression du compte :
fichiers des dépôts effacés (`removeDepositFiles`) ; du Cercle : `purgeCircleFiles`. Démo : rien (lecture vide). Guide (fiche « Capsule
temporelle ») et politique de confidentialité (2 novembre 2026 : conservation jusqu'à l'ouverture, un an au plus après le Plan).

**Album souvenir** (2026-11-23, demande de l'utilisateur pour sa soirée d'entreprise de début décembre, 70 personnes ; `lib/albums.ts` testé,
`routes/albums.ts` sur **`/api/albums`**, migration `20261208100000_photo_albums`, page publique **`/album?t=<jeton>`** = `pages/AlbumPage.tsx`,
carte `components/plans/AlbumCard.tsx` dans l'onglet Infos après les informations importantes, `client/src/lib/album.ts`, affiche
`client/src/lib/albumPoster.ts`, dictionnaire `i18n/<langue>/album.ts`) : un album de photos par Plan, **ouvert à qui a le lien, sans compte ni
app**. Ouvert par le créateur du Plan ou un gestionnaire du Cercle (« Ouvrir l'album souvenir » ; participants prévenus, `plan_activity` avec
`tab: 'infos'`). Tables **PhotoAlbum** (`planId` unique **SetNull = survit au Plan**, `circleId` Cascade, `token` 24 caractères, `eventEnd`,
`expiresAt` = fin + 7 jours, `audienceIds`, `noticeSentAt`), **AlbumPhoto** (`authorName`, `authorId?`, `deviceId`, `hidden`) et
**AlbumPhotoLike** (photo + appareil). Sans compte : identifiant d'appareil `evly_album_device` et prénom `evly_album_name` dans le navigateur
(en-tête `x-album-device`) ; chacun retire ses photos, l'organisation (`canManage`, aussi par jeton de connexion facultatif) masque ou retire
n'importe laquelle et peut créer un **nouveau lien** (l'ancien et ses QR codes ne marchent plus). Photos **réduites dans le téléphone** avant
l'envoi (`shrinkPhoto`, 2048 px) puis **refaites par sharp** (2048 px + miniature 480, sans métadonnées ni GPS) dans `STORAGE_DIR/albums/<id>/`,
servies par GET `/api/albums/files/:token/:key[-s].jpg` ; 600 photos par album, **plus de limite par personne** depuis le 2026-12-06 (avant : 60 par appareil ; `maxPerDevice` renvoyé = ses photos + places
restantes, pour les apps installées), 11 Mo par envoi, **600 envois / 30 min par
téléphone** (`x-album-device`) et 1 500 / 30 min par adresse internet (avant le 2026-12-02 : 120 par adresse, or tous les téléphones d'une salle
sur le même Wi-Fi partagent la même adresse), refus si le disque dépasse 85 %. Cœurs, visionneuse (`PhotoViewer`), ZIP de tout l'album. **Affiche** (même jour, bouton « Créer
l'affiche » de la carte) : A4 PNG 1654 × 2339 dessinée sur un canvas (style « Polaroïd » choisi par l'utilisateur parmi plusieurs propositions : fond crème, grand logo EvLY et
« Events Linked to You » en haut, QR code tracé module par module dans un polaroïd penché avec le titre de la soirée en italique, « Partage
tes photos de la soirée ! », 3 étapes, date de fin, adresse de l'album, « evly.ch » en grand en bas) ; aperçu, « Télécharger » (menu de partage dans les apps, `saveFile`) et « Imprimer » (site). Tâche horaire
`albumTick` (gated) : suit la fin et les participants du Plan tant qu'il existe, prévient **3 jours avant l'effacement** (type `album` →
`/album?t=…`, connu de `NotificationToast`), efface fichiers et lignes à l'échéance ; `purgeCircleFiles` efface les albums du Cercle. Les apps
≤ 1.0.60 n'ont pas la carte (l'album marche sur le site). Fiche « Album souvenir » du guide, politique de confidentialité du 23 novembre 2026.
Pas dans la démo.
**Partager l'album depuis sa page** (2026-12-05, demande de l'utilisateur) : sous « Ajouter mes photos », « Envoie le lien aux autres invités » avec **WhatsApp** (`wa.me`) et **Copier le lien** (texte `album.share.text`, ou `textView` sans « télécharge » si le téléchargement est coupé) ; bandeau **« EvLY.ch »** tout en haut de `/album` (lien vers www.evly.ch).
**Envoi des photos plus sûr** (2026-12-10, retour de l'utilisateur : un ami n'arrivait pas à envoyer ses photos par le lien, et sur Android les photos du dossier Téléchargements ne passaient pas ; `AlbumPage`) : une photo est reconnue par son type **ou par son extension** quand le téléphone n'en donne pas (`isPhotoFile`), et envoyée avec le type `image/jpeg` (le serveur refusait un fichier sans type) ; une sélection sans photo affiche « Aucune photo dans ta sélection » (avant : « L'album est plein », faux) ; sur Android, lien **« Choisir dans mes fichiers »** (second champ sans filtre de type : gestionnaire de fichiers au lieu de la seule galerie) ; **photos HEIC converties par le serveur** (`lib/heic.ts` testé : `isHeif` d'après le contenu, `heicToJpeg` par `heif-convert` du paquet **`libheif-examples`**, installé sur le serveur et dans `provision.sh` ; sharp précompilé ne lit pas le HEIC des téléphones, Chrome sur Android et le WebView ne savent pas le réduire) — album et capsule temporelle (`readablePhoto` avant sharp) ; la page envoie alors le HEIC tel quel ; un second essai si l'envoi n'a reçu aucune réponse ; **navigateur intégré d'une app** (Instagram, Facebook, Messenger, Snapchat, TikTok, LinkedIn) : encadré « ouvre cette page dans Chrome ou Safari » (Android : « Ouvrir dans Chrome » par une adresse `intent://`, et « Copier le lien ») ; après le prénom, le sélecteur s'ouvre directement depuis le bouton « Continuer » (plus de minuterie, qu'iOS peut bloquer).
**Enregistrer sans doublons** (2026-12-07, demande de l'utilisateur : tout retélécharger redonnait ses propres photos et celles déjà prises) : sur `/album`,
**« Enregistrer les N nouvelles photos »** = photos visibles sans les siennes (`mine`) ni celles déjà enregistrées sur l'appareil (`albumSavedIds` /
`markAlbumSaved` de `lib/album.ts`, `localStorage` `evly_album_saved_<albumId>`, coche verte sur la miniature ; marquées quand `SavePhotosModal`
appelle `onSaved` — toutes enregistrées ou tous les paquets partagés — ou quand le ZIP part), lien « Tout enregistrer quand même » ; **pastilles par
personne** (« Tout le monde · Moi · Robert… », dès 2 auteurs) qui filtrent la grille et le bouton, **plusieurs personnes à la fois** (un toucher ajoute, un second
retire, « Tout le monde » vide le choix ; « les photos de Robert, Julie, moi », clé `album.dl.meInList`) ; **« Choisir des photos »** (cases sur la grille,
barre en bas « Enregistrer N photos »). Sur ordinateur, même choix en ZIP : POST `/albums/public/:token/zip {ids}` → clé de 10 minutes gardée en
mémoire (`zipRequests`, droits de l'organisation compris si le téléchargement est coupé) puis GET `…/zip?k=<clé>` ouvert par le navigateur (la CSP
du site, `form-action 'self'`, interdit d'envoyer un formulaire à l'API). Textes `album.dl`. Les apps installées gardent « Enregistrer dans mes photos »
(tout) jusqu'à la prochaine version.
**Supprimer plusieurs photos** (2026-12-10, demande de l'utilisateur) : dans « Choisir des photos », bouton « Supprimer N photos » (ses photos, ou toutes
pour l'organisation, masquées comprises), confirmation qui signale les photos choisies qui ne sont pas à soi, puis DELETE photo par photo (4 à la fois) ;
téléchargement coupé : bouton « Choisir des photos à supprimer ». Textes `album.dl.selDelete*`.
**Cœur dans la visionneuse** (2026-12-10, demande de l'utilisateur) : photo ouverte en grand, bouton ♥ avec le nombre de cœurs (prop `onLike` de
`PhotoViewer`, champs `likes` / `liked` de `ViewerPhoto` ; absent des chats). Légende et boutons dans une même barre qui passe sur deux lignes au besoin.
**Tri des photos** (2026-12-10, demande de l'utilisateur, migration `20261219100000_album_photo_taken_at`) : ligne de tri au-dessus des photos de
`/album` — Dernières (ordre du serveur), Prise de vue, Personne (une section par personne), ❤️ Cœurs — mémorisée (`evly_album_sort`), suivie par la
visionneuse. **`AlbumPhoto.takenAt`** = date de prise de vue : le téléphone la lit dans le JPEG d'origine avant de le réduire (`photoExifDate` de
`client/src/lib/exifDate.ts`, champs `takenAt` / `takenOffset` de l'envoi) ; le serveur la lit lui-même quand la photo a encore ses métadonnées ou dans
le fichier d'origine (`findExifDate` de `server/src/lib/exifDate.ts` testé : HEIC compris, car heif-convert ne garde pas la date) et la préfère. Seule la
date est lue (décalage de la photo, sinon heure suisse ; invraisemblable = ignorée) ; sharp efface toujours le reste. Sans date (photos plus anciennes,
anciennes apps qui réduisent sans la lire) : rangée à son heure d'ajout.
**Album sans événement, avec ou sans compte** (2026-12-07, demande de l'utilisateur : l'album est une fonction phare pour attirer de nouveaux
utilisateurs ; migration `20261218100000_album_standalone`) : page publique **`/nouvel-album`** (`pages/NewAlbumPage.tsx`, textes `album.create`) —
nom, date de la soirée, et sans compte prénom + **email facultatif** (lien de l'album + rappel la veille de l'effacement, effacé avec l'album) —
→ POST `/api/albums/new` → `/album?t=…&nouveau=1` (carte « Ton album est prêt » : WhatsApp, affiche, copier). `PhotoAlbum.standalone` (sans
`planId`, rangé dans le **Cercle personnel** du créateur), `ownerEmail`, `ownerNoticeAt`. **Sans compte = invité léger** (`isLight`, même jeton
`evly_light_token` qu'« Organiser une sortie »), reconnu comme organisation de l'album par l'en-tête **`x-album-owner`** (`isManager` de
`routes/albums.ts`, qui remplace `canManage(optionalUser)` partout : lien, téléchargement coupé, suppression…). **Album gratuit** (`isFreeAlbum` :
sans événement et créateur encore léger) : **100 photos** (`ALBUM_FREE_MAX_PHOTOS`, message « crée ton compte ») et effacé **3 jours** après la
soirée ; avec un compte 600 / 7 jours. **Protections** : un seul album gratuit en cours par appareil (409 avec le jeton de l'album en cours),
3 créations par jour et par adresse internet (limiteur en mémoire), 300 albums gratuits ouverts au plus en tout (503), 10 albums sans événement
en cours par compte. **Passage au compte** (`upgradeOwnerAlbums` : 600 photos, 7 jours, même lien) à la validation de l'email (`/verify-email`) et
dans `absorbLightUser` (albums déplacés vers le compte et son Cercle personnel avant la suppression du Cercle léger) ; `deleteOrphanLightUsers`
épargne les invités légers qui ont un album. Emails `albumNew` / `albumSoon` (`i18n/emails`), rappel par `albumTick` dans les 24 h avant
l'effacement si l'album a des photos. Bandeau de l'organisation sur `/album` (« bientôt plein » dès 80 %), bloc « Toi aussi, un album pour ta fête ? »
pour les invités. Entrées : page de connexion (« Créer un album photo pour ma soirée »), section `#album` du site d'accueil. Compteurs
`funnel_album_free` / `funnel_album_account`. Politique de confidentialité du 7 décembre 2026, fiche « Album souvenir » du guide.
**Film de la soirée** (même jour, `lib/albumFilm.ts`, `components/plans/AlbumFilmModal.tsx`, textes `album.film`) : bouton sur `/album` pour
**tout le monde** dès 3 photos visibles, si le téléchargement est permis. Clip vertical 720 × 1280 : titre, jusqu'à 14 photos (les plus aimées,
remises dans l'ordre de la soirée, fondus et léger zoom), fin « Crée l'album de ta soirée · evly.ch » ; **pas de prénom sur les photos** (retiré à la demande de l'utilisateur). Dessiné sur un canvas et **encodé image par image** (WebCodecs `VideoEncoder` H.264 1080 × 1920 + `AudioEncoder` AAC, sinon Opus ;
musique calculée par `OfflineAudioContext` ; MP4 assemblé par **mp4-muxer**, `fastStart: 'in-memory'`), plus rapide que le temps réel ; sans WebCodecs,
secours par enregistrement en direct (`captureStream` + `MediaRecorder` sans découpage) : **rien n'est envoyé au serveur**. (2026-12-07 : dans les apps,
l'enregistrement en direct donnait une vidéo floue et un fichier partagé de 3 secondes.) Apps : **« Enregistrer dans mes photos »** (`saveVideo` de
`lib/saveFile.ts`, `Media.saveVideo`, album « EvLY » sur Android) et « Partager ». Musique **composée dans le code**
avec Web Audio (Douce, Festive, Pop, ou sans musique ; écoute de 8 s), donc libre de droits. Partager (menu de partage du navigateur avec le
fichier) ou enregistrer (`saveFile`). L'affiche de l'album est devenue `AlbumPosterModal` (partagée par `AlbumCard` et `/album`).
**Nom des photos téléchargées** (même jour, demande de l'utilisateur) : « Mariage de Léa et Tom - Julie - 003.jpg » partout (photo seule `?dl=1`,
ZIP, enregistrement dans le téléphone) — `albumPhotoName` (serveur `lib/albums.ts`, miroir `client/src/lib/album.ts`) ; numéro = place de la photo dans
l'album par ordre d'arrivée (`albumPhotoNumbers`, champ `n` de GET `/albums/public/:token`), le même pour tout le monde.
**Albums dans le Cercle et « Tous mes événements »** (2026-12-01, demande de l'utilisateur : une fois l'événement effacé, l'album était
difficile à retrouver ; `components/plans/AlbumList.tsx`, comme les capsules) : section repliable « 📸 Albums souvenirs » (ouverte par défaut,
`evly_albums_open`) en tête de la colonne du Cercle (`CircleAlbums`, GET `/albums/circle/:circleId`, membres du Cercle) et de « Tous mes événements »
(`MyAlbums`, GET `/albums/mine`) ; un album par carte (photos, « ouvert jusqu'au … »), toucher = `/album?t=…`. **Seulement les albums encore ouverts**
(7 jours après la fin) et **seulement pour qui a participé** (`seesAlbumInList` de `lib/albums.ts`, testé : `audienceIds` « Je suis in » / « Peut-être »,
participant actuel de l'événement, personne qui l'a ouvert, personne qui y a mis une photo avec son compte). Fiche « Album souvenir » du guide.
**Téléchargement coupé et suppression depuis la page de l'album** (même jour, demande de l'utilisateur, migration
`20261210100000_album_allow_download`) : `PhotoAlbum.allowDownload` (vrai par défaut), case « Autoriser le téléchargement des photos » et bouton
« Supprimer l'album » sur `/album` pour **l'organisation** (`canManage` : personne qui a ouvert l'album, créateur de l'événement, organisateurs du
Cercle), PUT `/albums/:id/download {allow}`, DELETE `/albums/:id` — possible jusqu'au bout des 7 jours, même l'événement effacé. Coupé : le serveur
refuse `?dl=1` et le ZIP (403) **sauf à l'organisation** (session dans l'en-tête : la page télécharge le ZIP par l'API, `zipAsManager`) ; les
images restent affichées ; plus de bouton ZIP ni « Enregistrer » (`noSave` de `PhotoViewer`), clic droit / appui long bloqués. Une capture d'écran
reste possible (dit dans l'app). GET `/albums/public/:token` renvoie `allowDownload` et `canDownload`.
**Écran noir de l'onglet Infos** (corrigé le même jour) : `AlbumCard` déclarait un `useState` après son `return null` (ajouté avec « Enregistrer
dans mes photos ») ; React plantait dès que l'album s'affichait, sur le site et dans la 1.0.64 (jamais publiée). **Tous les hooks avant un `return`
anticipé.**
**Adresse de l'album dans les résumés** (2026-11-24, demande de l'utilisateur ; `planAlbumInfo` / `albumUrl` de `lib/albums.ts`, album encore
ouvert seulement) : ligne « Album souvenir » cliquable avec la date d'effacement dans le **récapitulatif PDF** et son email (`planRecap.ts`), ligne
« Album souvenir : N photos » de **« En bref »** qui ouvre `/album` (GET `/plans/:id/summary` renvoie `album`) et ligne 📸 de **« Copier le
résumé »** ; **email « Les photos de … »** (`sendAlbumEndEmails` de `lib/reminders.ts`, textes `albumEnd` de `i18n/emails`) envoyé à la
suppression du Plan (24 h après sa fin, l'album restant ouvert environ 6 jours) aux participants « Je suis in » et « Peut-être » avec un email
vérifié, sauf Plan ou Cercle en silence, **même sans photo**.
**Album ouvert depuis l'app ou connecté** (même jour) : GET `/albums/public/:token` renvoie `canOpenPlan` (`getPlanAccess`) et `me` (prénom du
compte, sinon pseudo) ; bouton **« Retour au Plan »** en haut de la page (`/dashboard?planId=…&tab=infos`) et **plus de question du prénom** ;
à l'envoi, le serveur prend le prénom du compte de la personne connectée, jamais celui du formulaire (`accountName`).
**Panneau admin** (même jour) : cartes « Albums actifs » et « Photos des albums » (avec la taille des photos d'après la base) dans la vue d'ensemble
(GET `/admin/stats` → `albums`), bloc « Albums souvenirs » du panneau Stockage (taille réelle de `STORAGE_DIR/albums`, miniatures comprises,
albums ouverts, photos ; retirée de « Fichiers des Plans »).

**« Je suis dispo »** (2026-10-21, `lib/availability.ts` testé, `routes/availability.ts` sur `/api/availability`, migration
`20261024100000_availability`) : table **Availability** (une ligne par personne et par Cercle, remplacée à chaque déclaration :
`slot` `now` = 3 h / `tonight` = jusqu'au prochain 4 h heure suisse, `tags` parmi apero, manger, cine, sport, jeux, balade — 3 au plus —,
`note` 60 caractères, `minPeople` = « Plan proposé dès » choisi dans la fenêtre, 2–10, vide = seuil du Cercle — migration `20261025100000_availability_min_people` ; « Lancer un Plan » dès que le nombre de dispos atteint le plus petit seuil des personnes dispo, `readyThreshold` —, `expiresAt` ; étiquettes affichées en pastilles emoji + texte), effacée par le job horaire (gated) et filtrée à la lecture (membres actuels, sans personnes
masquées). `Circle.availabilityEnabled` (vrai en base pour les Cercles existants, mais **désactivé à la création depuis le 2026-10-22**, aussi pour les anciennes apps qui n'envoient rien ; à la création dans les paramètres avancés
et dans `CircleSettingsModal`, `AvailabilityField` ; le couper efface les dispos) et `Circle.availabilityThreshold` (2–10, défaut 3,
`parseThreshold`), tracés dans `CircleChangeLog`. **Notification `availability`** (app + push, jamais d'email) aux autres membres **à
chaque déclaration** (pas pour une retouche des étiquettes, `shouldNotify`), coupable par `User.availabilityPush` (défaut vrai,
`NotificationSettingsModal`), respecte le mode silencieux et les personnes masquées. GET /circles renvoie `dispo` (`count`, premiers
pseudos) → pastille verte « 🟢 N dispo » sur la carte du Cercle. Client : `AvailabilityPanel` en tête de `PlanList` (sous la
Discussion) avec la fenêtre « Je suis dispo » (moment, étiquettes, petit mot, plusieurs Cercles d'un coup) ; dès le seuil, **« Lancer
un Plan »** → `CreatePlanModal` (`suggestedTitle` + `fromAvailability.start`, `suggestedPlan` de `lib/availability.ts`) ; POST
/circles/:id/plans avec `fromAvailability: true` efface les dispos du Cercle. Démo : deux copains dispo ce soir dans « Les copains »
(`dispoOf`). Guide (fiche « Je suis dispo ») et politique de confidentialité (version du 21 octobre 2026). Noms : fr « Je suis
dispo », de « Ich hab Zeit », it « Sono libero/a », en « I’m free ».

**Découvrir** (2026-10-23, `server/src/lib/discover/` testé, `routes/discover.ts` public + `routes/adminDiscover.ts`, migration
`20261026100000_discover`, client `components/discover/`, `lib/discover.ts`, page publique **`/sorties`** = `DiscoverPage`) : événements
publics et **idées de sorties** de **Genève, Lausanne et du Valais** (régions `ge|la|vs`), visibles **sans compte**. Données par **sources**
(**DiscoverSource** : `openagenda` | `osm` | `ical` | `manual` | `partner`, état `active|pending|disabled`, licence et mention affichées,
`autoPublish` sinon file « À valider ») : **agenda officiel de la Ville de Genève sur OpenAgenda** (Licence Ouverte 2.0, `GENEVA_TYPE_MAP`,
publication automatique), **OpenStreetMap** par canton (ODbL, seulement les lieux avec nom et site web, en Suisse), **saisie manuelle** dans le
panneau admin (Lausanne, Valais, associations : des faits et le lien de l'organisateur, jamais de texte ni d'image recopiés), flux **iCal**
d'une salle qui a donné son accord, et partenaires **en attente** (Eventfrog, GeNEVERsleep, La Décadanse : jamais synchronisés tant
qu'inactifs). Sources par défaut créées au démarrage (`ensureDiscoverSources`, + 5 lieux genevois vérifiés à la main). Tables
**DiscoverEvent** (une ligne par jour, ou une seule ligne `multiDay` pour ≥ 3 jours / exposition ; `state` published|pending|hidden gardé
d'une synchronisation à l'autre), **DiscoverPlace**, **ProInterest**. Synchronisation (`syncDueSources`, gated comme les crons, toutes les
heures : agendas toutes les 12 h sur 30 jours, OSM chaque semaine, événements passés effacés) et bouton « Synchroniser maintenant ». GET
`/api/discover?region=&days=` (cache 5 min, vidé à chaque changement), POST `/discover/report` (« Signaler une erreur », email) et
`/discover/pro-interest` (5 / h). Client : bouton **« Découvrir »** de `CircleSidebar` (deux lignes de deux sur téléphone), vue sur toute la
largeur (`discoverActive` dans DashboardPage, pas de colonne de détail), région mémorisée (`evly_discover_region`), recherche (sans accents),
jours (14 jours), catégories en 4 groupes (Sortir, Spectacles, Culture, Activités), filtres repliés sur téléphone, avertissement « peut
contenir des erreurs », bouton **« Plus d'infos sur <site> »**, **« Y aller avec un Cercle »** (`DiscoverGoModal` → `CreatePlanModal` avec
`fromEvent` sans `sourcePlanId` + `url` dans la description ; sans compte → connexion), sources et licences en bas. **« Poster un événement
public »** (en-tête de Découvrir + menu ☰) : **« Prochainement disponible »** (`ProSoonModal`, aucun prix cité) + formulaire « Me prévenir ».
**Publier un Plan dans Découvrir** (2026-10-23, `lib/discover/planPublish.ts`, migration `20261027100000_discover_plans`) : réservé aux
comptes autorisés **à la main** (`User.canPublishDiscover`, bouton « Autoriser Découvrir » sur la carte d'un compte approuvé dans le panneau
admin, PUT `/admin/users/:id/discover` ; retirer l'autorisation supprime ses annonces ; les administrateurs le peuvent toujours), créateur du
Plan ou gestionnaire de son Cercle, Plan en **Mode annonce** avec une date de début (`publishBlocker` : `annonce|date|ended`). PUT / DELETE
`/plans/:id/discover {region, category}` ; GET `/plans/:id` renvoie `canPublishDiscover`, `discover`, `discoverBlocker` ; `/auth/me`
renvoie `canPublishDiscover`. Annonce = `DiscoverEvent.planId` (source `evly-plans`, « Organisateurs sur EvLY ») : titre, dates et lieu suivent
le Plan (`refreshPlanDiscover` après PUT /plans/:id), supprimée avec lui ; GET `/api/discover` ajoute `signupPath` (lien d'invitation du Plan,
créé au besoin) et calcule « complet » (cache serveur 5 min). Client : `PublishDiscoverModal` (menu ⋮ et icône 🧭 de l'en-tête du Plan),
bouton **« Voir l’événement »** (2026-12-05, avant « S'inscrire » : le but est de voir la fiche, pas de s'inscrire) sur la carte Découvrir, qui ouvre `/invitation?token=…&from=discover` : titre « Tout sur l’événement » et texte `auth.guest.eventText` au lieu de « Tu es invité(e) ! », fiche complète aussi pour une personne connectée (aperçu public `/invite/:token`), bouton « Je suis in » ; `from` gardé après la connexion. **Affiche de l’annonce** (2026-12-05) : l’affiche du Plan (pièce jointe `affiche-…`) devient l’image de l’annonce dans Découvrir (`syncPlanPoster` de `lib/discover/planPublish.ts` : copie réduite à 600 px par sharp dans `discover/img`, `imageSource` = `poster:<id>`, grande version faite d’après le fichier du Plan) ; mise à jour à la publication, à chaque modification du Plan, à l’envoi ou à la suppression de l’affiche, et au démarrage pour les annonces déjà publiées ; fichiers effacés au retrait de l’annonce. « Poster un événement public » explique la marche à suivre aux comptes autorisés.
Événement sur plusieurs jours : « Y aller avec un Cercle » propose un Plan de 3 h **aujourd'hui** (à l'heure de début, jamais avant
le premier jour ; `outingStart` de `DiscoverGoModal`), sinon à sa date de début. Avertissement « peut contenir des erreurs » en bas de la
page et phrase courte dans la fenêtre « Y aller avec un Cercle » (2026-10-24). **Idées de sorties** (2026-10-24) : 11 types OpenStreetMap de plus (`PLACE_KINDS` : caves, bains et spas, piscines
publiques, parcs de loisirs, bateaux, équitation, golf, châteaux, jardins botaniques, galeries, poterie, paintball / lancer de hache) ;
affichage en deux temps (`IdeasBrowser` de `DiscoverView`) : tuiles par type rangées en groupes (`KIND_GROUPS`, `KIND_EMOJI` de
`client/src/lib/discover.ts`), puis la liste d'un seul type avec filtre par ville au-delà de 8 lieux ; dans « Tout », un simple bandeau
vers les idées ; la recherche reste une liste directe. Bibliothèques (`amenity=library`) dans Culture ; **adresse** sous chaque lieu (`DiscoverPlace.address`, migration
`20261031100000_discover_place_address`, `osmAddress` d'après `addr:*`, champ dans la saisie admin), touchée → recherche Google Maps. Panneau admin › Découvrir : idées de sorties en tuiles par catégorie avec filtre par source (OpenStreetMap / saisis à la main) et
étiquette de source sur chaque lieu ; onglet **« Événements »** (à venir, recherche, « Masqués seulement », Masquer / Réafficher). Les
administrateurs ont aussi un bouton **« Masquer »** sur chaque carte de Découvrir (événement et lieu). **Un événement ou un lieu masqué
reste masqué** : la synchronisation met à jour les faits, jamais `state`. **GeNEVERsleep** (partenaire, 2026-10-25, `lib/discover/geneversleep.ts` testé) : flux JSON
réservé (`https://geneversleep.ch/partners/evly/feed.json`, spécification v1 : `id` stable = clé, `city_group` Genève / Lausanne,
`start` ISO, `categories`, `cancelled`), **une seule source** `partner-geneversleep` (« GeNEVERsleep », tout le flux, toutes villes ;
chaque événement rangé dans la région la plus proche de sa ville, `regionFromPlace` ; l'ancienne source `partner-geneversleep-la` est
supprimée au démarrage), type `geneversleep`, créée **en attente** : à activer dans le panneau admin quand l'adresse est en ligne, synchronisées toutes les 2 h ;
sans heure de début, l'événement est ignoré ; styles live / jazz / punk… → `concert`, sinon `soiree`. **Crédit obligatoire** « Source :
GeNEVERsleep » avec lien vers la page de l'événement : ligne sur chaque carte (`creditOf`, sources de type `geneversleep` / `partner`,
clé `discover.credit`). Versions demandées par le client : sans `v` (apps ≤ 1.0.32) = anciens types de lieux seulement, `v=2` (1.0.33 à
1.0.35) = tous les lieux, `v=3` (site et apps suivantes) = tout ; les clients sans crédit le reçoivent dans `priceText`. Étape suivante prévue (pas faite) : demande de compte pro vérifié (IDE, documents effacés après décision) et abonnement vendu sur le site. Panneau admin `DiscoverPanel` (sources, à valider, saisie, idées de sorties masquées, organisateurs intéressés). Onglet Sources **rangé par pays** (2026-12-05, `COUNTRIES` / `countryOf` : 🇨🇭 Suisse, 🇫🇷 France = DATAtourisme et régions `f…`), chaque pays dépliable avec ses sources OpenStreetMap regroupées (cantons / départements). Démo :
`demoDiscover` (fictif). Guide (fiche « Découvrir »), **conditions d'utilisation v5** (article « Découvrir », acceptation redemandée),
politique de confidentialité (23 octobre 2026 : OpenAgenda et OpenStreetMap sans données personnelles, signalement, « Me prévenir » gardé
2 ans au plus). Droits : seulement des sources sous licence ouverte ou avec accord ; reprendre en masse un agenda privé exposerait à la LCD
(art. 5 let. c).

**Découvrir par lieu et rayon** (2026-10-25, `lib/discover/geo.ts` testé, migration `20261101100000_discover_place_coords`) : plus de
boutons de région sur la page. Pastille « 📍 Genève · 25 km » → `PlacePicker` : « Autour de moi » (`navigator.geolocation`, redemandée à
chaque ouverture, **jamais gardée**), recherche d'une **ville ou d'un village** (GET `/api/discover/localities?q=`, répertoire officiel des
localités de **swisstopo** réduit dans `server/assets/localities.json`, 4 400 entrées, « © swisstopo », aucun service extérieur), rayon
10 / 25 / 50 km (distances de moins de 1 km en mètres, `kmLabel` ; rayon de 1 km essayé puis retiré le 2026-10-26 : la position arrondie à ~1 km le rend imprécis), récents et grandes villes (`BIG_CITIES`). Choix gardé sur l'appareil (`evly_discover_place`, `evly_discover_recent` ;
l'ancienne région devient sa ville). GET `/api/discover?lat=&lon=&radius=` (position arrondie au centième **par l'app** — depuis le site du 25 octobre et les apps 1.0.37 — puis par le serveur, ni enregistrée ni journalisée : **nginx note `/api/discover` sans ses paramètres**, format `sans_parametres`, dans `/etc/nginx/sites-available/evly.conf` et `deploy/infomaniak/nginx-evly.conf`) :
tout ce qui est dans le rayon (rectangle puis distance exacte) + les éléments sans position de la région la plus proche ; `distanceKm`
sur chaque événement et lieu (affiché « · 3 km », idées triées du plus proche). **`?region=` inchangé pour les anciennes apps.**
Positions : OpenAgenda et OSM fournissent les leurs (`DiscoverPlace.latitude/longitude` depuis cette date) ; sinon `withCoords` d'après la
ville, ou un nom de localité cité dans l'adresse / le lieu (à 80 km au plus du centre de la région) — appliqué à la synchronisation, aux
saisies admin, aux annonces de Plans, et au démarrage (`fillMissingCoords`). Régions des sources = **les 26 cantons** (`REGIONS` / `CANTONS`
de `lib/discover/model.ts`, `la` = Vaud, nom historique) : une source OpenStreetMap par canton (`osm-<code>`), **toute la Suisse** ;
`syncDueSources` fait une tournée à la fois, 8 cantons au plus par tournée, 20 s entre deux ; `overpass()` (`osm.ts`) réessaie sur
502 / 504 / 429 et passe aux serveurs de secours (overpass.private.coffee, overpass.kumi.systems). Raccourcis de villes de toute la
Suisse (`BIG_CITIES`). **Cantons et régions** (2026-10-26, migration `20261103100000_discover_canton`) :
`DiscoverEvent.canton` / `DiscoverPlace.canton` = code ISO (« VD ») déduit de la position (`cantonAt` : localité swisstopo la plus proche,
grille de 0,1°), rempli par `withCoords` (synchronisations, saisies, annonces) et au démarrage (`fillMissingCoords`). GET
`/api/discover?canton=VD` = tout le canton, sans rayon ni distance. GET `/discover/localities?v=2` (site et apps ≥ 1.0.37 ; sans `v`,
localités seules pour les anciennes apps) : cantons (`CANTON_NAMES`, noms dans les 4 langues) et **régions connues** (`AREAS` : La Côte,
Riviera, Gruyère, Chablais, Haut-Valais, Oberland bernois, Engadine… — un centre et un rayon de 10 ou 25 km, pas de limites officielles)
avant les localités. Client : `Spot.canton`, libellé « Vaud (canton) » (`cantonLabel`), raccourcis des cantons romands
(`ROMANDIE_CANTONS`) dans `PlacePicker`.
Apps : `ACCESS_COARSE_LOCATION` (Android, position
approximative, Android 12+) et `NSLocationWhenInUseUsageDescription` (Info.plist + `InfoPlist.strings` ×4). Politique de confidentialité
(25 octobre 2026) et fiche « Découvrir » du guide mises à jour. Étape suivante prévue : agendas OpenAgenda des communes vaudoises.
**Eventfrog** (2026-10-26, `lib/discover/eventfrog.ts` testé ; accord par email de Jonas Hufschmid, COO, et conditions générales § 17
« Utilisation de l'API ») : **Public API v1** (`https://api.eventfrog.net/public/v1`, jeton `Bearer`), clé « Public API: Read »
**`EVENTFROG_API_KEY`** dans `/etc/evly/app.env`, **limitée à l'adresse IP du serveur** (179.237.127.103) et **valable jusqu’au 26.10.2030
(à renouveler avant)** ; compte Eventfrog de l'utilisateur. Une source `partner-eventfrog` (type `eventfrog`, **toute la Suisse**, créée en
attente) : à chaque synchronisation (12 h), catégories (`/rubrics`, thèmes `parentId` → nos catégories par `PARENT_CATEGORY` /
`RUBRIC_CATEGORY`), **tous les événements des 30 jours** (≈ 20 000, 1 000 par page), lieux par paquets de 100 gardés sur le disque
(`STORAGE_DIR/discover/eventfrog-locations.json`, relus après 30 jours), 2,2 s entre deux requêtes (30 / min, 2 000 / jour) : environ
3 minutes ; « Synchroniser maintenant » la lance en arrière-plan. Titre en français sinon dans la langue de l'organisateur (jamais traduit
ni modifié), prix « CHF x » s'il y a une billetterie, complet / annulé, plusieurs jours dès 3 jours. **Règles d'Eventfrog** : « Source :
Eventfrog » et lien vers la page de l'événement (type présenté aux clients comme `partner`, crédit dans `priceText` pour les apps ≤ 1.0.35),
mise à jour chaque jour, **retrait de tout ce que l'API ne fournit plus, même déjà commencé** (`saveEvents` avec `removeMissing`), événements
sans position écartés (`needCoords`), données et clé jamais transmises. **Images** (2026-10-26, `lib/discover/images.ts`, migration
`20261102100000_discover_event_image`) : pour les événements des **14 prochains jours** seulement, `emblemToShow` téléchargée après la
synchronisation, refaite par sharp (600 px de large, JPEG, sans métadonnées) dans `STORAGE_DIR/discover/img/<clé>.jpg`, servie par GET
`/api/discover/img/<clé>.jpg` (public, cache 1 an) ; `DiscoverEvent.imageKey` / `imageCredit` envoyés aux clients, `imageSource` (adresse
d'origine) jamais ; nouvelle image = nouvelle clé, fichiers sans événement effacés à chaque synchronisation. **Jamais d'adresse d'image
Eventfrog dans l'app.** Client : bandeau 2:1 en haut de la carte (`EventCard`) avec « © crédit » en surimpression. **Toucher l'image l'ouvre en grand** (2026-11-21, `PhotoViewer` des chats avec `noSave` et `caption` = titre + crédit) : GET `/api/discover/img/<clé>-l.jpg` = grande version (1200 px de côté au plus, `largeImage` de `lib/discover/images.ts`), **fabriquée seulement au premier appel** d'après `imageSource` (pas de copie pour toutes les images : disque), effacée avec l'image, petite version servie en secours (cache 1 h). **Séries** : des organisateurs saisissent chaque soirée d'un groupe
(`groupId`) avec une fin des semaines plus tard ; dans un groupe de plusieurs dates, chaque date redevient une soirée (`inSeries`). **Doublons
entre sources** (`lib/discover/dedupe.ts` testé, appliqué par GET /api/discover) : même titre (ou l'un contenu dans l'autre, 12 caractères au moins), même jour, même endroit (moins de 1 km ou même
ville) → une seule annonce, **celle qui a une photo** (choix de l'utilisateur, 2026-10-26 : les soirées Eventfrog l'emportent sur la ligne « sur plusieurs jours » de la Ville qui les couvre), sinon la source la plus sûre, qui garde les titres des autres pour la recherche (`aliases`) (`SOURCE_RANK` : Plans, saisie, agenda de Genève, iCal, GeNEVERsleep, Eventfrog) ; une date
couverte par le même événement « sur plusieurs jours » d'une autre source est aussi retirée. Usage limité à « annoncer l'événement » :
« Y aller avec un Cercle » à faire valider lors de l'appel avec Eventfrog (Priska Hubler, en français).

**Plus d'idées de sorties** (2026-11-14, `lib/discover/osm.ts`) : OpenStreetMap garde aussi un lieu **sans site web** s'il a un téléphone,
des horaires ou une fiche Wikidata, et les idées de **plein air** (`OUTDOOR_KINDS`) avec un nom seulement ; le lien mène alors à sa fiche
openstreetmap.org (« Voir sur la carte »). Nouveaux types : `cinema`, `theatre`, `grillade`, `plage`, `vue` (avec Wikidata), `parc_ville`
(avec Wikidata), `jeux_enfants` (noms d'écoles ou de jeux écartés, `NOT_A_PLAYGROUND`), `accrobranche`, `luge`, `ski`, `bar` (bar, pub, biergarten) et `discotheque` (groupe « Sortir le soir », site web, téléphone ou horaires exigés) ; groupes « Plein air »
et « Hiver » (l'hiver en tête de novembre à mars, `KIND_GROUPS` du client). Doublons : même nom à moins d'un kilomètre. **Clients `v=4`**
(site et apps suivantes) ; `v=2` / `v=3` ne reçoivent que les anciens types (`PLACE_KINDS_V3`). Valais : de 191 à environ 380 idées.
**Suisse Tourisme** (2026-11-14, `lib/discover/myswitzerland.ts` testé) : OpenData API de MySwitzerland.com (`https://opendata.myswitzerland.io/v1`,
en-tête `x-api-key`, clé **`MYSWITZERLAND_API_KEY`** dans `/etc/evly/app.env`, compte info@evly.ch sur developer.myswitzerland.io ; paramètres
`lang`, `page`, `hitsPerPage` ≤ 50). **Pas d'agenda d'événements** : seulement des idées de sorties — attractions (≈ 1 460, type d'après
`classification` : `attractionKind`) et itinéraires SuisseMobile (≈ 2 550 : `tourKind`, distance ajoutée au nom, départ en ville). Source
`myswitzerland` (une seule, toute la Suisse, chaque lieu rangé dans la région la plus proche, synchronisée chaque semaine, « Synchroniser
maintenant » en arrière-plan). **Licence CC BY-SA 4.0** : « Suisse Tourisme – MySwitzerland.com, SuisseMobile » dans les sources et lien vers la page
MySwitzerland de chaque lieu (libellé « MySwitzerland.com ») ; pas d'images (droits propres à chaque photo). Nouveaux types : `nature`, `patrimoine`,
`excursion`, `randonnee`, `raquettes`, `velo`, `ski_fond` (groupe « Balades et randonnées »). Doublons avec OpenStreetMap : `dedupePlaces` garde la fiche
de Suisse Tourisme (même nom à moins de 500 m).
**Carte de Découvrir** (2026-11-14, `components/discover/DiscoverMap.tsx`, chargée à la demande avec `lazy`) : bouton « Liste | Carte » (mémorisé,
`evly_discover_view`), **Leaflet 1.9.4 + leaflet.markercluster 1.5.3**, fond **swisstopo** (`wmts.geo.admin.ch`, carte nationale en couleur, EPSG:3857,
« © swisstopo ») — le navigateur demande les images à swisstopo (politique de confidentialité, et `img-src` de la **CSP nginx**, ajouté dans
`deploy/infomaniak/nginx-evly.conf` **et à la main sur le serveur**). Épingles : emoji du type (idées), corail 🎟️ (événements filtrés), regroupées ;
toucher = fiche en bas (`EventCard` / `IdeaCard` avec « Y aller avec un Cercle »). Rayon dessiné, point bleu pour « Autour de moi », canton = cadrage sur
les épingles. GET `/api/discover` renvoie `lat` / `lon` (arrondis à 5 décimales) sur chaque événement et lieu. **« Y aller avec un Cercle » sur les idées
de sorties** : `DiscoverGoModal` avec `place` (titre, lieu, lien ; date à choisir, fin calculée).
**Idées de sorties réorganisées** (2026-11-17, demande de l'utilisateur : « on s'y perd ») : **5 groupes** (`KIND_GROUPS` de
`client/src/lib/discover.ts` : Manger et sortir, Sport et nature — la neige en tête l'hiver —, Jeux et défis, Culture, Détente et loisirs) ; chaque
groupe montre **une ligne de tuiles** dans son ordre (3 sur grand écran, 4 sur téléphone) puis « + N autres » ; les types à un seul lieu sont réunis
dans **« Autres »** (`others:<groupe>`, cartes avec le type affiché). **Filtres rapides** (`QUICK_FILTERS`, `matchesQuick`) : Avec des enfants
(drapeau `family`), À l'intérieur, Dehors, Ce soir (déduits du type). « Près de toi » (6 idées proches) et le **filtre par localité** dans la liste d'un type ont été **retirés le
2026-11-17** à la demande de l'utilisateur : c'est le lieu choisi en haut de Découvrir qui fait foi. Côté client seulement (`IdeasBrowser` de
`DiscoverView`).
**Carte et filtres des idées** (2026-11-17) : les filtres des idées (type ouvert, « Autres », filtres rapides, spécialité des restaurants) sont gardés
dans `DiscoverView` et appliqués par `visibleIdeas` **à la liste comme à la carte** (avant, la carte montrait toutes les idées). Site d'accueil :
les sorties en direct montrent d'abord les agendas publics ; **aucune annonce n'est écartée pour sa langue** (filtre allemand / anglais essayé puis
retiré le même jour à la demande de l'utilisateur).
**Restaurants par spécialité** (2026-11-17, demande de l'utilisateur) : type d'idée `restaurant` (OpenStreetMap `amenity=restaurant`, nom +
site web, téléphone ou horaires, sans avis ni notes), groupe « Sortir le soir » ; `DiscoverPlace.cuisine` (migration `20261203100000_discover_place_cuisine`)
= spécialité regroupée par `cuisineOf` (`CUISINES` de `lib/discover/model.ts` : suisse, française, italienne, méditerranéenne, japonaise, chinoise,
asiatique, indienne, orientale, africaine, latino, grill, burgers, poisson, végétarienne, autre ; `diet:vegan|vegetarian=only` → végétarienne). Dans la tuile
« Restaurants », pastilles par spécialité avec leur nombre (`CUISINE_EMOJI`, `cuisineLabel` du client), et la spécialité sur chaque carte. **Clients `v=5`** ;
`v=4` (apps 1.0.54 à 1.0.57) ne reçoit pas les restaurants (`PLACE_KINDS_V4`). Visibles après la synchronisation OpenStreetMap suivante.
**Adresse des événements** (2026-11-17, demande de l'utilisateur) : `DiscoverEvent.address` (migration `20261202100000_discover_event_address`),
remplie par OpenAgenda (`location.address`), DATAtourisme (rue + code postal), GeNEVERsleep (`address` / `venue_address` si le flux les donne) et
Eventfrog (`eventfrogAddress` : champs du lieu lus de façon tolérante — `street`/`addressLine`, `zip`/`postalCode`, `city` — **noms non vérifiés**, à
contrôler après une synchronisation ; les lieux gardés sans adresse sont relus une fois) ; Suisse Tourisme donne aussi l'adresse de ses attractions.
`EventCard` affiche l'adresse sous le lieu (sinon « Voir sur la carte » d'après la position), touchée → Google Maps. Visible après la synchronisation suivante.
**Recherche et filtres ensemble** (2026-12-13, demande de l'utilisateur) : le mot clé s'ajoute aux filtres « Quand » et « Quoi », qui restent
affichés pendant une recherche (avant, ils disparaissaient) ; seules les catégories présentes dans les résultats sont proposées.
**« Élargir à 50 km »** : moins de 20 événements dans le rayon → le client regarde jusqu'à 50 km et propose d'élargir s'il y en a 10 de plus.

**Toute la France dans Découvrir — étape 1 : les événements** (2026-12-01, demande de l'utilisateur ; métropole seulement, Corse comprise) :
- **Données** : `server/src/lib/discover/france.ts` (**généré** d'après geo.api.gouv.fr, Licence Ouverte : 96 départements avec leur commune la
  plus peuplée comme centre, 13 régions et leurs départements ; miroir des noms dans `client/src/lib/france.ts`) ; `assets/localities.json`
  contient les **34 836 communes** de métropole (5e valeur `1` = commune de 20 000 habitants ou plus).
- **Régions** : `REGIONS` = cantons suisses (`SWISS_REGIONS`) + `f` + numéro pour chaque département (`FRENCH_REGIONS`, `f2A` / `f2B` pour la
  Corse) ; `Region` = `SWISS_REGIONS[number] | \`f${string}\``. **Sources OpenStreetMap seulement pour la Suisse et `OSM_FRENCH_REGIONS`
  (Ain, Haute-Savoie)** : les idées de sorties du reste de la France sont l'étape 2 (prévue : chargement à la demande par département).
- **Événements** : DATAtourisme, **une source par région administrative** (`datatourisme-<code INSEE>` ; `datatourisme` = Auvergne-Rhône-Alpes,
  l'ancienne source Ain + Haute-Savoie élargie au démarrage), 250 pages au plus par source, environ 35 000 événements sur 30 jours pour toute la
  France (1 000 requêtes / heure chez DATAtourisme).
- **Sources suisses isolées** : `locateCity` / `locateInText` / `nearestRegion` prennent un pays (`CH` par défaut) — une source suisse ne
  rattache jamais un lieu à une commune française du même nom, ni un événement à un département.
- **Recherche** (GET `/discover/localities`) : `v=4` (site, apps ≥ 1.0.65) = tous les départements et les **régions administratives**
  (`kind: 'frregion'`, code `R` + code INSEE, « R53 » = Bretagne ; GET `/api/discover?canton=R53` cherche dans tous ses départements) ; `v=3`
  (apps ≤ 1.0.64, qui n'ont les noms que de l'Ain et de la Haute-Savoie) : seulement ces deux départements, mais toutes les communes. Ordre des
  communes : localités suisses et grandes villes françaises d'abord. Position acceptée : lat 41,3–51,2, lon −5,3–10,6.
- **Carte** : swisstopo en Suisse, **Plan IGN** (Géoplateforme `data.geopf.fr`, gratuite, sans clé, « © IGN ») ailleurs, choisi d'après le centre
  de la carte (`inSwitzerland`, contour approximatif ; **swisstopo gardé jusqu'à 25 km de la frontière**, `useSwissMap` / `kmToSwitzerland`, car sa carte
  couvre aussi la France voisine alors que l'IGN laisse la Suisse en blanc — 2026-12-02 : en zoomant sur Genève, la carte devenait blanche) ; `data.geopf.fr` ajouté à `img-src` de la CSP (`deploy/infomaniak/nginx-evly.conf` **et à
  la main sur le serveur**). Raccourcis « Grandes villes de France » dans `PlacePicker`.
- Politique de confidentialité (1er décembre 2026 : IGN, DATAtourisme pour toute la France), guide, textes de Découvrir, page d'accueil et fiche
  Découvrir mis à jour.

**Heure inconnue** (2026-12-05, demande de l'utilisateur : « 00:00 » affiché) : DATAtourisme ne donne souvent pas d'heure (769 dates sur 790 autour d'Aniane) ; `DiscoverEvent.noTime` (migration `20261216100000_discover_event_no_time`, posé par `normalizeDatatourismeEvent` quand `startTime` manque, `startAt` = minuit à Paris) → la carte montre une icône de calendrier (la date sur la carte géographique), ces événements viennent après ceux à heure fixe du même jour, « Y aller avec un Cercle » propose 14 h. Les apps ≤ 1.0.67 affichent encore « 00:00 ». **Lien** : site du premier contact qui en a un (pas seulement le premier contact), sinon celui de l'office de tourisme, sinon la **fiche publique de l'événement sur data.datatourisme.fr** (champ `uri`, choix de l'utilisateur : environ un événement sur deux n'a qu'un téléphone).

**Toute la France dans Découvrir — étape 2 : les idées de sorties, chargées à la demande** (même jour, `lib/discover/onDemand.ts` testé) : la
première fois que quelqu'un regarde un coin de France (lieu et rayon, département, région), GET `/api/discover` appelle `ensureFrenchIdeas`
(`departmentsFor` : départements des communes à moins du rayon + 5 km, ou ceux du département / de la région, 12 au plus), qui crée la source
`osm-f<code>` (`config.onDemand`) et la charge **en arrière-plan, un département à la fois, 20 s entre deux** ; la réponse porte `ideasLoading: true`
et l'app affiche « Les idées de sorties de ce coin de France arrivent… » puis redemande toutes les 45 s (10 fois au plus) sans effacer l'écran.
Ensuite, `syncDueSources` rafraîchit ces départements **une fois par mois** (les autres sources OpenStreetMap : chaque semaine) et ne charge jamais
lui-même un département pas encore demandé. Requête Overpass : `area["ISO3166-2"~"^FR-75[A-Z]?$"]` (Paris FR-75C, Métropole de Lyon FR-69M).
Une première demande peut échouer si Overpass est saturé : la source reste « jamais chargée » et une nouvelle visite la relance.

**France voisine dans Découvrir** (2026-11-01, d'abord l'**Ain et la Haute-Savoie**) : régions `f01` / `f74` (codes « canton » `01` / `74`,
`isFrenchRegion`, `isFrenchCode`) à côté des cantons ; communes des deux départements ajoutées à `server/assets/localities.json` (geo.api.gouv.fr,
Licence Ouverte) ; `cantonAt(lat, lon, country)` cherche parmi les localités du **même pays** que la source (un événement de Chêne-Bourg ne finit
pas en Haute-Savoie). **DATAtourisme** (`lib/discover/datatourisme.ts` testé, source `datatourisme`, plateforme nationale, Licence Ouverte 2.0) :
API `https://api.datatourisme.fr/v1/entertainmentAndEvent` (paramètre `filters`, ex. `isLocatedAt.address.hasAddressCity.isPartOfDepartment.insee[in]=01,74
AND takesPlaceAt.endDate[gte]=…`, 100 par page, 1 000 requêtes / heure), clé **`DATATOURISME_API_KEY`** dans `/etc/evly/app.env` (compte de
l'utilisateur, info@evly.ch). Une ligne par date (12 au plus), période de 3 jours et plus = « plusieurs jours », heure de Paris ; **crédit exigé par
la licence** = auteur de la donnée (`hasBeenCreatedBy`, souvent l'office de tourisme) + date de mise à jour, colonne `DiscoverEvent.credit`
(migration `20261111100000_discover_credit`) affichée sur la carte (anciennes apps : dans `priceText`). Pas d'images pour l'instant. OpenStreetMap
`osm-f01` / `osm-f74` (`FR-01`, `FR-74`). Recherche : départements, Pays de Gex, Genevois français, Chablais français, Lac d'Annecy, Chamonix, Bugey
(seulement pour `/discover/localities?v=3` : les apps ≤ 1.0.42 demandent `v=2`) ; raccourcis « France voisine » du `PlacePicker`. Position
acceptée par `parsePoint` : latitude 45,4–48, longitude 4,6–10,6. Politique de confidentialité (1er novembre 2026) et guide mis à jour ; les
conditions d'utilisation parlaient déjà d'« agendas publiés sous licence ouverte » (pas de nouvelle acceptation).

**Parcours simplifié** (2026-11-03, demande de l'utilisateur : « le parcours usager est un peu complexe ») :
- **Premier lancement** (`components/ui/WelcomeScreen.tsx`) : un compte sans Cercle ni Plan (GET `/plans` vide, conditions acceptées, pas
  d'intention Père Noël en cours — `kindIntentRef`) voit « Salut … ! Que veux-tu faire ? » : Organiser une sortie (→ « + Nouveau Plan »),
  Rejoindre mes amis (code ou lien collé, `joinTarget` → `/rejoindre?code=` ou `/invitation?token=`), Créer mon groupe (`CreateCircleModal`) ;
  « Plus tard » (`evly_welcome_later_<userId>`, sur l'appareil) et « Voir un exemple » (`/demo`). Plus jamais dès qu'il y a un Cercle.
- **« + Nouveau Plan »** en tête de `CircleSidebar` (`onNewPlan`) → `CreatePlanModal` avec `targets` (= `kindCircles`, Cercles où l'on peut créer
  un Plan) : ligne **« Avec qui ? »** (un Cercle ou **« Juste un lien »** = Cercle personnel par POST `/circles/personal`), « Qui voit ce Plan ? »
  remis à zéro au changement de Cercle ; `handleQuickCreated` ouvre le Plan dans son Cercle (`keepPlanRef` : le chargement des Plans du Cercle ne le
  ferme pas). Après la création d'un Plan standard, la fenêtre « Inviter » s'ouvrait seule (`openTab` `invite` de `PlanDetail`, toujours
  possible) : **retiré le 2026-11-13** à la demande de l'utilisateur, le Plan s'ouvre sur sa fiche. POST `/plans/:id/guest-link` tolère deux demandes simultanées (P2002 → relecture).
- **Moins de boutons** (même date, demande de l'utilisateur après « + Nouveau Plan ») : en tête de `CircleSidebar`, **un seul « + Créer »** (menu :
  Plan standard, Plan spécifique → liste des types `PLAN_KINDS`, « Proposer des dates » du Cercle ouvert si permis — `onProposeDates`,
  `CreateCirclePollModal` de DashboardPage —, Créer un Cercle, Rejoindre un Cercle) ; puis **deux boutons** « Tous mes plans » et « Découvrir » ;
  « Mes Cercles » avec le tri sur la même ligne, recherche en dessous. **Calendrier** = sélecteur « Liste | Calendrier » en tête de « Tous mes plans »
  (`PlansViewToggle`, props `onCalendar` / `onList`). **Contacts** dans le menu ☰. Bouton « Créer » du bas de `PlanList` **sur tous les écrans**
  (retiré du grand écran puis remis le jour même : trop difficile à trouver). **En-tête du Plan** : « Inviter » et « Modifier » écrits (grand écran), tout le reste dans le menu ⋯ (plein écran, agenda, story,
  photos, récap, historique, réglages, répétition, supprimer, quitter) ; crayon à côté du titre sur téléphone seulement.
- **Lieu « À définir »** (`PlaceField` de `PlanFormParts`, création et modification) : `locationTbd: true` accepté par `missingPlanBasics`, Plan
  sans lieu ; fiche : « Ajouter le lieu » (qui peut modifier) sinon « Lieu à définir », idem sur `PlanCard`. Fin calculée comme avant (début + 3 h).
- **Fiche du Plan** : Trajets, Votes et Dépenses **cachés tant qu'ils sont vides** (GET `/plans/:id` renvoie `content`, `planContent` : trajets /
  demandes / voyages, sondages / matchs / roues, dépenses / remboursements / « qui apporte quoi »), aussi pour le créateur ; rangés sous
  **« + Ajouter »** (carte sur téléphone, bouton au bout de `PlanTabBar` via `trailing`) qui les ouvre (`revealed`) ; un lien direct (notification)
  vers une rubrique vide l'affiche. **« Tu viens ? »** : un membre du Cercle qui n'a pas encore répondu voit les trois réponses en grand ; POST
  `/plans/:id/join` accepte `rsvp` (`maybe`, `out` ; sans rien = `in` pour les anciennes apps), « Absent(e) » n'occupe pas de place et ne prévient
  personne. Fiche « Créer et modifier un Plan » du guide.

**Colonne d'un Cercle simplifiée** (`PlanList`, 2026-10-23, demande de l'utilisateur : « simple pour ceux qui n'utilisent pas tout ») :
en-tête = nom, description sur une ligne (dépliable), boutons **« Membres (N) »** et **« Inviter »**, cloche barrée seulement si le Cercle
est en silence, et un menu **⋯** (silence, paramètres, copier le code, supprimer / voter, quitter) ; le code est aussi dans « Inviter ».
**Ce qui est vide est masqué** : section Sondages seulement s'il y en a ; Discussion en carte seulement avec des messages récents, sinon un
petit bouton « 💬 Discussion » ; « Qui est dispo ? » en carte seulement si quelqu'un est dispo, sinon une pastille « Je suis dispo »
(`AvailabilityPanel` `compact`), les deux boutons sur une même ligne. **Un seul bouton « Créer »** en bas : menu **Plan standard / Plan spécifique / Proposer des dates** (depuis le
2026-10-24 ; « Je suis dispo » n'y est plus, il reste à côté de la Discussion), ou directement l'action s'il n'y a qu'un choix. La discussion reste activée par
défaut à la création (choix de l'utilisateur).

**Plans spécifiques** (2026-10-24, `client/src/lib/planKinds.ts`, serveur `lib/planKinds.ts` testé, migration
`20261030100000_plan_kind`) : « Créer › Plan spécifique » ouvre la liste des types — `surprise`, `pere_noel`, `assemblee` (créateur et
organisateurs du Cercle seulement), `organisation`, `annonce`, `cours`, `jeux`, `voyage`. `kindPreset` pré-règle `CreatePlanModal`
(titre, dates, durée proposée, fonctions, règles, répétition, infos importantes, encadré du type) ; **tout reste modifiable**. Surprise :
« Pour qui ? » (`VisibilityField` en haut, Cacher à… obligatoire — sauf s'il n'y a personne à qui le cacher, « Juste un lien » : simple conseil `surprise.linkNote`, `canHide`) ; Soirée jeux : au moins un jeu (quiz, killer, mot piège, équipes) ;
Assemblée : textes au vouvoiement, sans Plan pour plusieurs Cercles. Après la création, le Plan s'ouvre sur la rubrique du type
(`onCreated(plan, tab)` → `handlePlanCreated` → `openTab`). `Plan.kind` (null = standard, recopié par les répétitions) sert aux
statistiques : compteur anonyme `plankind_<type>` (PageVisit, `countPlanKind`) et Plans en cours, panneau admin « Types de Plans »
(`PlanKindsPanel`, GET `/admin/plan-kinds`, partie Statistiques). **Père Noël secret de ce type** : dates 24 déc. 12 h → 31 déc. 22 h,
révélation possible dès le tirage (`canRevealNow`), et elle **termine le Plan le soir même** (`zurichEndOfDay`, historique `endDate`,
`revealEndsPlan` dans GET /santa). Fiche du guide « Plan standard ou Plan spécifique ».

**Calendrier** (`CalendarView`, refait le 2026-10-23) : un **point par Plan** d'un seul jour (3 au plus, puis « +N ») et un **trait**
continu pour un Plan sur plusieurs jours (du jour du début au jour de fin ; une fin avant 6 h du matin ne compte pas comme un jour de
plus ; 2 traits au plus l'un sous l'autre), dans la **couleur du Cercle** (GET /plans renvoie `circle.color`), légende sous le mois ;
toucher un jour liste aussi les Plans qui le traversent (avec leurs dates).

**Mes contacts** (2026-10-21, `lib/contacts.ts` testé, `routes/contacts.ts` sur `/api/contacts`) : bouton « Contacts » à côté de
« Tous mes plans » / « Calendrier » (`CircleSidebar`, trois boutons côte à côte sur téléphone) → `ContactsView` (colonne 2,
`contactsActive` dans DashboardPage) : **personnes avec qui on partage un Cercle non personnel**, comptes normaux seulement, **sans
les personnes masquées** (`UserBlock`), prénom + @pseudo (jamais le nom de famille), Cercles en commun (touchés → ouverts), recherche
dès 5. Rien de nouveau n'est révélé : pas de modification de la politique de confidentialité. **Fiche d'une personne** (`PersonSheet`,
actions fournies par DashboardPage via `PhotosProvider actions`) : GET `/contacts/:userId` → Cercles en commun, **Plans à venir en
commun** (les deux sans « Je passe », **sauf Plans à liste réservée** — Mode annonce — si l'on n'est ni créateur du Plan ni
gestionnaire de son Cercle), « Faire un Plan » (Cercle en commun → `CreatePlanModal` ouvert par DashboardPage, `createPlanIn`),
« Inviter » dans mes autres Cercles (POST `/circles/:id/invitations` habituel, `invited` si une invitation attend). Fenêtre
« Inviter » d'un Cercle : **« Parmi mes contacts »** (`ContactPicker` de `InviteModal`, GET `/contacts?circleId=…` = contacts pas
encore membres), cases à cocher, une invitation par personne. Démo : `demoContacts` / `demoPerson` de `lib/demo.ts`. Fiche « Mes
contacts » du guide.

**Sans réseau** (2026-10-21, `lib/connection.ts`, `components/ui/OfflineBanner.tsx` monté dans `main.tsx`) : l'intercepteur axios
(`services/api.ts`) marque « hors ligne » toute requête **sans réponse** (une réponse, même une erreur, remet en ligne), comme
l'événement `offline` du navigateur ; bandeau « Pas de connexion » en haut (bouton « Réessayer »), vérification de `/health` toutes
les 5 s, puis « Connexion rétablie » et événement `evly-online` → `DashboardPage` recharge tout (`refreshAll`, le premier chargement
des Cercles compris). **`AuthContext` n'efface plus le jeton sans réseau** (avant, ouvrir l'app hors ligne déconnectait) : seulement
sur 401 / 403 / 404 de `/auth/me`, sinon il réessaie au retour du réseau.

**Consultation sans réseau** (2026-11-14, demande de l'utilisateur, `lib/offlineCache.ts`, `lib/offlinePrefetch.ts`) : le client API
(`services/api.ts`) garde dans **IndexedDB** (`evly-offline`) la dernière réponse des GET listés dans `CACHEABLE` (Cercles, Plans, fiche
d'un Plan, chat `?all=1`, « En bref », tâches, déroulé, planning, trajets, transports publics, matériel, dépenses, jeux, discussion du
Cercle…), rangée par compte (identifiant tiré du jeton) ; **sans réponse du serveur** (réseau coupé ou délai de 12 s dépassé), la version
gardée est resservie (`fromCache: true`) et `OfflineBanner` dit de quand elle date, puis se réduit en pastille après 6 s. **Une écriture
sans réseau** reçoit `err.response.data.error` = « Pas de connexion : réessaie quand le réseau revient. » ; le chat d'un Plan bloque l'envoi.
**Prochains Plans** : après chaque GET /plans en ligne (`refreshBell` de DashboardPage), `prefetchUpcoming` charge d'avance, pour les Plans
en cours ou dans les 3 jours avec « Je suis in » / « Peut-être », la fiche, « En bref », le chat et les rubriques actives, la liste des Plans
de leur Cercle, et **l'affiche** en image (`blobPut`, reprise par `Poster` d'InfosTab si l'image ne charge pas) ; au plus 1×/30 min par
Plan (`evly_offline_prefetch`). Effacé à la déconnexion et quand le serveur refuse le jeton (`clearOfflineCache`), entrées de plus de 21 jours
et au-delà de 600 effacées au démarrage. **Toute nouvelle rubrique à consulter sans réseau s'ajoute dans `CACHEABLE` (et dans
`prefetchUpcoming` si elle sert le jour J).** Pas de documents PDF ni de photos de la galerie hors ligne ; rien n'est écrit hors ligne
(pas de file d'attente). Fiche « Sans réseau » du guide, politique de confidentialité du 14 novembre 2026.

**Bouton retour Android et fenêtres** (2026-10-14, `lib/backClose.ts`) : `useBackClose(onClose, actif)` inscrit une
fenêtre dans une pile ; `NativeChrome` ferme d'abord celle du dessus (`closeTopOverlay`) avant `evly-back`. Branché dans
`Modal` (toutes les fenêtres standard), `GuideModal`, `PersonSheet`, la visionneuse photo du chat, le menu photo du chat,
la roue plein écran, les cartes du Match et « Choisir », et depuis le 2026-11-04 les menus « Créer » et ⋯ de `PlanList`, le menu ☰ de
`CircleSidebar` et le menu ⋯ de `PlanDetail` (le menu « Créer » restait ouvert après un retour). **Toute nouvelle fenêtre plein écran hors `Modal` doit
l'appeler.** (Conditions d'utilisation exclues : à accepter.)

**Signaler / masquer** (2026-10-02, exigence Apple 1.2 et Google pour le contenu
des utilisateurs, `lib/moderation.ts`, `routes/moderation.ts`) : « Signaler »
sur le message d'un autre membre (chat des Plans et des sondages,
`ReportMessageModal`) → **MessageReport** (copie chiffrée du texte, motif),
email d’alerte sans contenu à info@evly.ch (`REPORTS_EMAIL`), traitement dans AdminPage
(`ReportsPanel` : supprimer le message pour tous ou classer ; la copie est
effacée dans les deux cas). **Historique** (2026-12-05, `ReportHistoryPanel`, GET `/admin/reports/history`) : signalements traités (messages et photos), motif, qui a signalé, décision, date et administrateur (`resolvedById`, migration `20261217100000_report_resolved_by` ; vide pour les décisions plus anciennes), filtres Tous / Messages / Photos ; sans le texte des messages (effacé à la décision). « Masquer » (**UserBlock**, case du signalement,
annulable dans « Mon profil ») : messages cachés côté client
(`user.blockedUserIds` de /auth/me) et **aucune notification de cette
personne** — `notifyUser` ignore les notifications dont l'`actorId` est masqué
par le destinataire (renseigner `actorId` pour toute nouvelle notification
déclenchée par quelqu'un ; covoiturage volontairement exclu).

**Proposer une amélioration** (2026-10-04, `lib/suggestions.ts`, `routes/suggestions.ts`) : menu ☰
→ `SuggestionModal` (type idée / problème / autre, 1 000 caractères, **pas de capture d'écran** —
choix de l'utilisateur ; appareil et version de l'app ajoutés automatiquement), table
**Suggestion** (cascade à la suppression du compte), 5 par personne sur 24 h, email à info@evly.ch
(avec le texte). La personne suit ses suggestions dans la même fenêtre (GET /suggestions/mine,
statut + réponse). Admin : `SuggestionsPanel` (GET/PUT /admin/suggestions) — statut
new / review / planned / done / declined + réponse ; passer en `planned` ou `done` notifie la
personne (`suggestion_update`, push + app, lien `/dashboard?suggestions=1` qui rouvre la fenêtre
via `CircleSidebar`). Mentionné dans la politique de confidentialité.

**Plan express — « Organiser une sortie »** (2026-10-05, `lib/express.ts`, `routes/express.ts`,
page publique **`/organiser`** = `OrganizePage`) : un Plan en 30 secondes **sans compte**, puis un
lien d'invitation (`/invitation?token=…`, réponses sans compte comme d'habitude). Entrées : bouton
sur la page de connexion (`AuthPage`), boutons « Organiser une sortie » de `decouvrir.html`, adresse
`/organiser` pour les publicités. Le Plan va dans le **Cercle personnel « Mes Plans »** de
l'organisateur (`Circle.isPersonal`, un par personne, `getOrCreatePersonalCircle`, admission
`creator`), date de fin = date de la sortie + 24 h. On n'invite **jamais dans ce Cercle** (2026-11-03) : pas d'onglet « Par le Cercle » dans « Inviter » d'un de ses Plans (`circlePersonal` de `PlanDetail`), pas de bouton « Inviter » dans son en-tête (`PlanList`). Sans compte, l'organisateur est un **invité
léger** (`isLight`, même jeton `evly_light_token`) : il ne peut que créer ses sorties (POST
/api/express, 3 par jour et par connexion, `skipFailedRequests`) et en suivre les réponses
(GET /api/express/mine, rafraîchi toutes les 15 s). Avec un compte (jeton normal), POST /api/express
range le Plan dans son « Mes Plans ». Inscription avec le jeton : même compte (comme les réponses
sans compte). **Connexion à un compte existant : `absorbLightUser` transfère aussi ses Plans
(creatorId) et son Cercle personnel** (fusionné dans le « Mes Plans » du compte s'il existe).
Nettoyage : `deleteOrphanLightUsers` et « Retirer ma réponse » passent par `deleteUserAccount`
(Circle.creator n'a pas de onDelete). « Cercles créés » (admin) exclut les Cercles personnels.

**Démo sans compte** (2026-10-05, `client/src/lib/demo.ts`, route **`/demo`**) : lien « Essayer la
démo » sous le bouton Plan express de `AuthPage` et dans la note de `decouvrir.html`. Tout tourne
**dans le navigateur**, rien n'est envoyé au serveur ni écrit en base : drapeau `evly_demo` en
`sessionStorage` ; `services/api.ts` passe alors par `demoAdapter` (faux serveur), `lib/socket.ts`
renvoie `demoSocket` (faux temps réel : messages, réactions, modification), `AuthContext` ouvre la
session fictive d'Alex, `lib/media.ts` sert les photos de `public/demo/photos/`, `registerPush` ne fait
rien. Données = vraies réponses du serveur enregistrées une fois sur une base jetable avec des
personnes fictives (`public/demo/data.json`, scripts et mode d'emploi dans
`server/scripts/demo-site/` — **à régénérer si l'API change de forme**), dates décalées au
chargement en jours entiers. Actions simulées en mémoire : réponse, « vu », informations
importantes, modification d'un Plan créé par Alex, « qui apporte quoi », sondages (Plan et dates),
dépenses (soldes recalculés comme `lib/expenses.ts`), remboursements, covoiturage, chat du sondage,
création d'un Cercle et d'un Plan, **planning des bénévoles** du loto (s'inscrire, gérer les postes :
Alex est organisateur du Cercle), **mode silencieux** (2026-10-05) et **Père Noël secret** (2026-10-07,
« Noël entre copains 🎄 » dans Les copains, tirage déjà fait : liste d'envies, cadeau prêt, messages
anonymes avec une réponse simulée quelques secondes plus tard ; tirage, ajout et révélation renvoient
le 403 de la démo), **Killer** (« J'ai eu ma cible » : la cible confirme 3 s plus tard, nouvelle
mission), **tournoi** (scores du championnat, classement recalculé) et **cagnotte** (participation, « J'ai
payé », idées, votes, réglages d'Alex) (2026-10-07). « Foot de la semaine » montre
un Plan récurrent (titre sans jour de la semaine : les dates sont décalées au chargement). Le reste renvoie un 403 « Dans la démo, cette action n'est pas
disponible… ». Deux Cercles de plus (2026-10-11) : **« Collègues »** (« Afterwork de fin de mois 🍻 » créé par Alex, match « Où va-t-on pour l'afterwork ? » : les collègues ont joué, oui de tous à la brasserie ; vue complète de Sarah via `matchViewers` dans `ids.json`) et **« Team évènements »** (« Atelier peinture 🎨 », planning des bénévoles, Alex organisateur du Cercle et « Peut-être » : s'inscrire le passe en « Je suis in »). Bandeau `DemoBanner` (Créer mon compte / Quitter) en haut du tableau de bord ;
déconnexion = quitter la démo. Compteur `funnel_demo` (« Démo ouverte »).
**Démo réduite à 4 Cercles le 2026-10-29** (demande de l'utilisateur : 7, c'était trop) : **Les copains** (DEMO6X), **Famille Rochat**
(DEMO5X), **Best collègues** (DEMO4X) et **Association Jeunesse de Montvert** (DEMO3X), codes fixés dans `seed.js` (la démo reconnaît les
Cercles à leur code). L'association reprend la fête du village (Planning, affiche), la course des 10 km (Mode annonce, liste d'attente, réponses
sans compte) et l'**Assemblée générale 2026 ouverte** (vote à bulletin secret en cours, Alex vote pour lui et pour Yann par procuration), plus
« Foot de la semaine ⚽ » (récurrent, complet, liste d'attente, en silence). Danse, Boxe et Team events retirés (avatars et illustrations
supprimés). **`/demo` = « Que veux-tu découvrir ? »** (2026-10-29, `DemoPage` + `components/ui/DemoChoices.tsx`, aussi en fenêtre depuis « Voir la démo » de
`AuthPage`) : une tuile par exemple — Sortie entre amis (raclette) et chaque Plan spécifique (surprise, Père Noël, jeux, voyage, cours, annonce,
organisation, assemblée ; ordre fixé le 2026-11-01 : Sortie entre amis, Surprise, Assemblée, Organisation, Père Noël, Annonce, Cours, Soirée jeux, Week-end ou voyage) — et « Tout voir » (`?voir=tout`, démo complète). `?voir=<exemple>` = **démo resserrée** (`startDemo(clé)`,
`evly_demo_focus`, `focusOnPlan` de `lib/demo.ts`) : le seul Cercle de l'exemple (code `DEMO-FOCUS` : ni discussion ni dispo) avec ce seul
Plan, ouvert sur sa rubrique ; exemples dans `DEMO_SHOWCASE` de `data.json` ([id du Plan, rubrique], écrit par `seed.js` → `ids.json`
`showcase` → `capture.js`). Père Noël (`?voir=pere-noel`, page `/pere-noel`) : Cercle « La famille », Plan « Noël en famille 🎁 », sans
Trajets, Votes ni Dépenses. Organisation : « Fête de fin d'année 🎉 » (Best collègues) avec **Tâches, Déroulé et Idées** à regarder (écritures
refusées), lots de tâches dépliés dans la démo ; échéances des tâches décalées comme les dates (`shiftDay`). Depuis le 2026-10-30, un exemple s'ouvre sur la **page principale** (liste des Cercles sur téléphone,
Cercle de l'exemple ouvert sur grand écran) et non dans la rubrique. **Assemblée de la démo jouable de bout en bout** (2026-10-30, `lib/demo.ts`) :
voter, clore un vote, ajouter / retirer un candidat, ouvrir un vote ou une élection, élire (bulletins des autres simulés), clore
l'assemblée ; **PV et récapitulatif PDF** = vrais PDF générés une fois (`server/scripts/demo-site/pdf.js`, `client/public/demo/pdf/
assemblee-{pv,recap}-<langue>.pdf`, servis par `demoPdf` du `demoAdapter`). Sur `/demo` même,
`AuthContext` ne charge rien (sinon la redirection interrompait le chargement et faisait quitter la démo). Le paragraphe suivant décrit
la version du 2026-10-17.
**Démo refaite le 2026-10-17** (`server/scripts/demo-site/seed.js`, demande de l'utilisateur : des cas concrets pour chaque type
d'utilisateur, toutes les fonctions parcourues). Alex est membre des **7 Cercles**, tous avec la discussion ouverte (messages dans
`CIRCLE_CHATS` de `lib/demo.ts`, Cercles reconnus par leur code `DEMO1X`…`DEMO7X`, textes traduits par `i18n.json`) :
**Studio Danse Arc-en-Ciel** (Salsa débutants récurrent et complet avec liste d'attente, Bachata intermédiaire avec sondage
Homme / Femme pour équilibrer les couples, Stage hip-hop avec infos importantes et programme, Gala en Mode annonce avec affiche),
**Boxing Club du Rhône** (entraînement récurrent en silence, Trophée du Rhône avec planning et affiche, AG ouverte avec procuration
de Yann), **Association Jeunesse de Montvert** (pétanque / équipes, soirée quiz terminée, Europa-Park avec dépenses CHF et
covoiturage, AG de printemps convoquée), **Best collègues** (afterwork / match, pot de départ surprise de Sophie avec cagnotte, repas
de Noël avec Père Noël secret, sondage et covoiturage, sondage de dates « Sortie bowling »), **Famille Rochat** (80 ans surprise de
Mamie avec qui apporte quoi et photo, Noël en famille avec roue et dépenses, vacances au Tessin avec transports publics),
**Les copains** (raclette chez Tom, week-end au chalet Killer + mot piège, concert avec réponses sans compte et dernier retour,
Noël entre copains, anniversaire surprise de Tom avec cagnotte) et **Team events** (fête du village pour 2 Cercles avec planning et
affiche, réunion du comité avec plan du site, course des 10 km en Mode annonce complète avec liste d'attente). Affiches et documents
fictifs : `affiches.html` → `node affiches.js`. Photos des 7 Cercles (2026-10-18) : illustrations liées à chacun (salle de danse, ring, village, afterwork,
anniversaire, chalet, fête) dans `public/demo/circles/<code>.svg`, générées par `client/scripts/demo-circles.py`, ajoutées
par `demoAdapter` (GET /circles, `DEMO_CIRCLE_PHOTOS`). Nouvelles personnes : avatars dans `client/scripts/demo-avatars.py`.
**Créer dans la démo** (2026-10-25) : un Cercle créé dans la démo est rejoint quelques secondes après par cinq amis fictifs
(`friendsJoinCircle`, Tom, Emma, Noah, Chloé, Julie, comme après l'envoi du lien) ; un Plan créé garde ses réglages récents (`kind`,
`enabledFeatures`, répétition, « Qui voit ce Plan ? », règles) et s'ouvre sur la rubrique de son type. **Père Noël secret d'un Plan créé**
(`startDemoSanta` / `drawDemoSanta`) : les membres du Cercle répondent « Je suis in » avec leurs envies (`ui.demoApi.santaWishes`), le
tirage marche en mémoire (la personne tirée a des envies), le Père Noël d'Alex écrit 5 s après (`santaHello`). Les autres fonctions à
activer d'un Plan créé (quiz, Killer, assemblée…) renvoient le message « pas disponible dans la démo ». Parcours filmé dans la vidéo 48.
**« Juste un lien » dans la démo** (2026-11-06) : POST `/circles/personal` crée le Cercle « Mes Plans » d'Alex (`ui.demoApi.personalCircle`) et POST
`/plans/:id/guest-link` renvoie un lien fictif ; les amis d'un Secret Santa de ce Cercle arrivent en invités quand le lien est demandé
(`santaByLink`). Parcours filmé dans la vidéo 48 refaite.

**Démo mise à jour le 2026-12-02** (demande de l'utilisateur) : données refaites avec le serveur du jour (`seed.js` + `capture.js`), plus une
**Soirée jeux de société 🎲** (Les copains, compteur de points : Uno terminé, Skyjo en cours ; exemple `?voir=jeux`), Julie **à deux** à la raclette
et cherchant **2 places** en covoiturage, une **réponse citée** dans le chat, un **moment en parallèle** dans le Déroulé ; chat enregistré par
`?all=1` (réponses comprises) et marqué lu (sinon tout était entouré de « Nouveau ») ; `demoAdapter` répond « rien » aux albums et aux noms de
famille. Bandeau de démo marqué `data-demo-banner` (masqué dans les vidéos).

**Bouton Aide et vidéos d'aide** (2026-12-02, demande de l'utilisateur ; `components/ui/HelpModal.tsx`, `lib/helpVideos.ts`, textes `ui.help`) :
entrée **« Aide »** en tête du menu ☰ de `CircleSidebar` (d'abord une icône « ? » à côté de la cloche, retirée le même jour : la barre du bas
coupait le pseudo ; choix de l'utilisateur) → fenêtre **Aide** : « EvLY en vidéo » (une ligne par vidéo : image, titre, explication,
durée, « Vu » sur l'appareil — `evly_help_seen`), puis Guide complet, Proposer une amélioration, info@evly.ch (lien « Essayer la démo » retiré le 2026-12-05, demande de l’utilisateur).
Lecteur plein écran `HelpPlayer` (Échap, retour Android). Section **« EvLY en vidéo »** (`#videos`) sur la page d'accueil (`HelpVideosSection`).
**7 vidéos**, sans voix : 1 Un Cercle, 2 Inviter, 3 Événement simple, 4 Partir d'un modèle, 5 Répondre et s'organiser, 6 Découvrir, 7 Rester
informé (20 à 36 s). **Français seulement pour l'instant** (les autres langues affichent les vidéos françaises avec une phrase ; à tourner plus
tard, demande de l'utilisateur) : `HELP_AVAILABLE` liste les vidéos et leur durée par langue — une vidéo absente n'apparaît pas. **Fichiers hors
du code** (les apps ne grossissent pas) : `/srv/evly/videos/<langue>-<n°>.mp4` + `.jpg` (image d'attente), servis par nginx à
`www.evly.ch/aide/videos/` (bloc `location ^~ /aide/videos/` ajouté dans `deploy/infomaniak/nginx-evly.conf` **et à la main sur le serveur**),
envoyés à la main (`scp` vers `evly@…:/srv/evly/videos/`). **Fabrication** : `tuto.js` dans `~/Desktop/01-EvLY/03_Marketing/04_Videos/Vidéos d'aide
(sources)/` — la démo (`/demo?voir=amis` : un seul Cercle) filmée par la capture continue de Chrome (l'enregistrement vidéo de Playwright reste à la
taille CSS), carte de titre, légende et rond à chaque toucher ajoutés par-dessus, code de démo et adresse locale remplacés à l'image, rythme
`PACE` = 1,4 (choisi par l'utilisateur : ni trop lent ni trop rapide), montage par `ffmpeg-static` (720 px, H.264). Lancer la démo en local
(`npx vite --port 5173`), puis `node tuto.js <dossier> <n°> [langue]`. Vidéos rendues : `Vidéos d'aide/` du même dossier. Une vidéo à refaire
quand l'écran qu'elle montre change.

**Campagne « Père Noël secret »** (2026-10-29, page publique **`/pere-noel`** = `pages/SantaPage.tsx`, textes `i18n/<langue>/noel.ts`) :
explique la fonction (étapes, fonctions, pour qui, FAQ), en décor de Noël (`components/noel/ChristmasDecor.tsx` : neige qui tombe,
guirlande, sapin et cadeaux en SVG, sol enneigé ; animations coupées avec `prefers-reduced-motion`) ; « Organiser mon Père Noël secret » mémorise l'intention sur l'appareil 7 jours
(`lib/newPlanIntent.ts`, `evly_new_plan`, survit à la validation de l'email) puis envoie vers l'inscription (ou le tableau de bord) ;
DashboardPage, **après l'acceptation des conditions**, ouvre `KindCircleChooser` (Cercles où l'on peut créer un Plan, ou « Avec un lien
d'invitation » = Cercle personnel par POST `/circles/personal`) puis `CreatePlanModal` avec `kind` `pere_noel`. Page d'invitation
(`/invitation`) d'un tel Plan sans compte : encadré « Pour participer au tirage, crée ton compte » (`santa` de GET `/api/invite/:token`).
Sur `AuthPage` (`santaSeason`, **6 nov. → 25 déc.** (avancée le 2026-11-04 au lancement de la campagne ; retirée le 2026-11-01, d’abord du 25 oct.)) : grand écran = panneau `SantaPanel` à droite de la connexion (sapin, neige, « Organiser »
= mode inscription + intention, « Voir un exemple ») ; téléphone et tablette = carte sous le formulaire vers `/pere-noel`. Depuis le 2026-11-08 : Père Noël dessiné (`SantaScene`) à la place du sapin, titre **« Secret Santa »** (`noel.panelTitle`, de « Wichteln ») et sous-titre sans parenthèses (`noel.panelSub`). **Depuis le 2026-12-13 (demande de l'utilisateur : plus de Secret Santa sans compte, la démo en permettait un complet)** : le panneau de grand écran n'a plus « Voir un exemple » mais « Organiser mon Secret Santa », et la carte du téléphone (« Organiser ») ouvre aussi l'inscription avec l'intention (`startSanta` d'`AuthPage`) ; sur la page Amis et famille, plus de « Comment ça marche » vers `/pere-noel` et la carte « Secret Santa » de « Voir aussi » ouvre l'inscription (`startSantaSignup` de `LandingPage`). `/pere-noel` existe toujours (liens déjà partagés) avec son lien vers la démo. Compteurs `pere_noel` (visites) et `funnel_cta_santa`. Visuels
Instagram : `~/Desktop/01-EvLY/03_Marketing/03_Reseaux_sociaux/Instagram - Père Noël secret/` (LISEZMOI, un .txt par visuel).
**Provenance des visiteurs** (même date, `lib/source.ts` client, `SOURCES` / `countSourceSignup` de `lib/funnel.ts`) : un lien `?src=` de la
liste fermée (instagram, tiktok, facebook, whatsapp, email, affiche, partenaire) compte une visite `src_<source>` par session et garde la
source 30 jours sur l'appareil (`evly_src`) ; jointe à `/auth/register` et `/auth/google` (nouveau compte), elle compte
`src_<source>_signup`. Panneau admin « Provenance des visiteurs » (`SourcesPanel`, GET `/admin/sources`, partie Statistiques). Politique de
confidentialité (version du 29 octobre 2026).

**Secret Santa en ligne sans compte** (2026-11-17) : essayé puis **abandonné le même jour** à la demande de l'utilisateur (tout tenait à un
lien, risque de faux tirages, les personnes n'allaient pas dans l'app). `/secret-santa` (et tout `/secret-santa/…`) renvoie vers **`/pere-noel`**
(le Secret Santa se fait dans l'app) ; nginx redirige encore `/secret-santa/o|p/<jeton>` vers `/secret-santa?…` (bloc gardé, sans effet gênant).
Tables `OnlineSanta` / `OnlineSantaPerson` (migration `20261204100000_online_santa`) **gardées vides** : `deleteExpiredOnlineSantas` les vide
chaque heure ; les supprimer demande une migration destructive, à faire seulement avec l'accord de l'utilisateur. Leçon gardée : **ne jamais créer
de page publique à plusieurs niveaux d'adresse** (`base: './'` de Vite : `./assets` ne se résout pas depuis `/a/b/c`, écran bloqué sur le logo).

**Site d'accueil** (2026-11-17, demande de l'utilisateur : « faire un vrai site au lieu de juste un point de connexion ») : **`/`** sur le web
= `pages/LandingPage.tsx` (textes `i18n/<langue>/landing.ts`), route `Home` d'`App.tsx` : **les apps ouvrent toujours `/auth`**, une personne
connectée va à `/dashboard`. La connexion reste sur **`/auth`**. Sections : en-tête (Sorties, Démo, langue, Se connecter, Créer un compte),
accroche « Fini les 300 messages pour savoir qui vient samedi. » avec un **téléphone dessiné et animé** (pas de captures, choix de l'utilisateur),
avant / après (groupe de discussion vs Plan), « Pour tous tes groupes » (onglets amis, famille, collègues, associations, pros, avec un exemple de la
démo `?voir=`), 6 fonctions phares, **sorties en direct** autour de Genève (Découvrir, chargées quand la section arrive à l'écran, une par titre
et par catégorie), confiance (gratuit, sans pub, données, Suisse ; l'histoire de la cafétéria retirée le 2026-11-17 à la demande de l'utilisateur), **bloc Secret Santa
de saison** sous l'accroche (`SantaHighlight`, `santaSeason` de `lib/season.ts` partagé avec AuthPage, 6 nov. → 25 déc. : « Organiser mon Secret Santa »
= inscription puis création du Plan « Père Noël secret », « Comment ça marche » → `/pere-noel`, exemple de la démo), questions fréquentes, dernier appel, pied de page
(brochures, confidentialité, contact). Compteurs `home` (visites) et `funnel_cta_home` (clics « Créer mon compte »). Titre et description de la
page posés par JavaScript ; **pas encore de version prérendue** pour les moteurs de recherche (étape suivante possible), ni de pages par public.
**Site d'accueil animé** (2026-11-21, demande de l'utilisateur : « plus dynamique, navigation interactive et innovante ») : accroche
**« On organise moins. On se voit plus. »** (de « Weniger organisieren. Mehr zusammen sein. », it « Organizziamo meno. Ci vediamo di più. », en « Less
organising. More getting together. ») qui apparaît mot par mot, **centrée**, suivie de « Fini les 300 messages pour savoir qui vient… » avec une fin qui change, **toujours sur sa propre ligne**
(samedi, anniversaire de Mamie, entraînement, AG, Secret Santa) ; effets dans `components/landing/LandingFx.tsx`, textes `landing.fx` :
**téléphone qu'on touche** (`InteractivePhone` : les réponses arrivent puis « À toi ! », toucher « Je suis in » ajoute « Toi » avec des confettis),
**histoire d'un samedi** (`StoryScroll`, section `#comment` : le téléphone reste collé — à droite sur grand écran, en haut sur téléphone — et son écran
suit les 5 étapes du défilement : groupe qui déborde, Plan créé, réponses, qui apporte quoi / trajets / dépenses, Découvrir), **section « En bref »**
(`#en-bref`, même jour : remplace l'avant / après « La même soirée… », jugé redondant ; **vraie capture** du « En bref » de « Raclette chez Tom » dans la
démo, une par langue dans `public/landing/en-bref-<langue>.png`, prises sur grand écran en ne gardant que la fenêtre), **« Pour qui ? »** avec un Plan d'exemple coloré par
public et les fonctions du public choisi mises en avant (« Pour toi ») dans « Tout au même endroit », **points de navigation** sur le bord et barre de
progression sous l'en-tête (`SideNav`, sections `accueil`, `comment`, `en-bref`, `pour-qui`, `fonctions`, `sorties`, `confiance`, `questions`),
chiffres qui défilent dans « Confiance » (`CountUp`), cartes qui s'inclinent (`Tilt`), boutons aimantés (`Magnetic`), apparitions au défilement
(`Reveal`). Sans bibliothèque ; tout s'arrête avec `prefers-reduced-motion`.
**Accroche, Secret Santa et « En bref » en téléphones dessinés** (2026-12-01, demande de l'utilisateur : « comme Comment ça marche »,
`components/landing/LandingPhones.tsx`, textes `landing.heroPhone`, `landing.santaStory`, `landing.brief`) : cadre commun `PhoneShell` et histoire
au défilement générique `StickyStory` (`LandingFx.tsx`, aussi utilisée par `StoryScroll`). **Accroche sur fond clair** (dégradé orange pâle, deux
halos) avec `HeroPhone` : invitation sur l'écran verrouillé (2,6 s ou toucher), réponses qui arrivent, « Je suis in » à toucher (confettis ; seul au
bout de 9 s), puis l'événement complet (qui apporte quoi, voiture, dépenses, chat) (bulles autour du téléphone retirées le même jour, demande de l'utilisateur).
**Secret Santa** (section `#secret-santa` de « Amis et famille », de saison) : **depuis le 2026-12-13, simple liste des 5 étapes** (demande de
l'utilisateur : les écrans de téléphone n'apportaient pas grand-chose) — titre et explication sur grand écran (5 colonnes), titre seul sur téléphone,
puis les deux boutons ; `SantaStory` et ses écrans ont été retirés (textes `landing.santaStory.s1…s5` réutilisés). Toute section avec un téléphone
collé (`StickyStory`) reste en `overflow-clip`, jamais `overflow-hidden`. **« En bref »** (`BriefPhone`) : feuille dessinée dont les lignes arrivent une à une, la puce de gauche allumée
s'entoure avec ses lignes dans le téléphone (défile toute seule, s'arrête quand on touche une puce), puis « Copier le résumé » devient un message
dans le groupe avec le lien sans compte. Les captures `public/landing/en-bref-<langue>.png` ne servent plus.
**Accroche allégée** (même jour, demande de l'utilisateur : « trop de choses dès le départ ») : seulement le bandeau, le titre, « Fini les 300
messages… » avec sa fin qui change et les deux boutons ; le paragraphe (`landing.hero.text`), « Tes invités répondent même sans compte » et les
badges des stores (gardés dans la dernière section) ont été retirés du haut.

**Site d'accueil par public** (2026-12-13, demande de l'utilisateur après lecture des statistiques — 940 visites depuis le 17 novembre, 9 clics
« Créer mon compte », 82 démos ouvertes en 30 jours — : « on répète certaines choses, c'est long jusqu'en bas ; il faut cibler plus vite qui
regarde ; à un professionnel, on ne parle pas d'apéro ») : `LandingPage` refait. On choisit son public — **Amis et famille / Associations et clubs /
Professionnels** — et la page ne montre plus que lui ; **sélecteur toujours visible dans l'en-tête** (2e ligne sur téléphone) pour passer de l'un
à l'autre (une même personne peut être concernée par plusieurs), et cartes « Vous organisez aussi pour… » en bas. Adresses **`/amis`,
`/associations`, `/professionnels`** (routes de `App.tsx`, lisibles même connecté, jamais dans les apps ; titre et description par public), choix
gardé sur l'appareil (`evly_home_audience`) et repris par `/`. Sans choix, `/` = accroche « On organise moins… » + pastilles des 3 publics,
choix en grand, 3 étapes, confiance, questions. Page d'un public : accroche avec **téléphone dessiné piloté par 4 fonctions phares** (défilent
seules jusqu'au premier toucher, `FeatureScreen`), 6 autres fonctions, 3 étapes, « Voir aussi » (démos ciblées `?voir=`, brochure, album, Secret
Santa, vidéos en fenêtre), confiance, 5 questions du public, appel final. Secret Santa de saison seulement pour « Amis et famille ». Vouvoiement
pour associations et professionnels en français et en italien (tutoiement pour les amis ; allemand toujours « du »). **Un seul bouton « Créer mon
compte gratuit » partout** (pas de libellé par public : on croirait à des comptes payants), collé en bas sur téléphone. Textes : `landing.aud`
(4 langues ; anciennes sections `audiences`, `features`, `discover`, `trust`, `brochures`, `album`, `final` retirées). Compteurs `home_<public>` et
`funnel_cta_home_<public>` (`friends|clubs|pros`) dans le panneau admin. Plus sur l'accueil : « Comment ça marche », « En bref », sorties en direct,
section album et vidéos (composants `StoryScroll`, `BriefPhone` gardés). **Section « Mode Organisation »** (même jour, demande de l'utilisateur) sur les pages Associations et Professionnels (`OrgSection`, après
« Ce qu'EvLY fait pour vous ») : fenêtre dessinée à 4 vues qui défilent seules — rôles et droits (tableau qu'on règle en touchant les cases,
rien n'est enregistré), équipes et direction (avec groupe automatique), « Pour qui ? », cockpit —, exemples par public (`landing.aud.<public>.org` :
FC Montvert / Studio Arc-en-Ciel), textes communs `landing.aud.org` ; bouton « Demander le mode Organisation » (email à info@evly.ch, **sans le mot « gratuit »** : le mode Organisation ne sera gratuit que pour les premières organisations ; le mode
reste activé à la main). Sur téléphone (même jour, comme l'accroche) : pastilles au-dessus de la fenêtre, fenêtre de hauteur fixe coupée
en bas, explication de l'onglet dessous ; la pastille active défile à l'écran (`usePillRow`, aussi dans l'accroche).
**Version prérendue pour Google** (2026-12-13, `client/scripts/prerender.mjs`, entrée `client/src/prerender.tsx`, `npm run prerender` lancé
par deploy.sh après `npm run build`) : `/`, `/amis`, `/associations`, `/professionnels` sont rendues **en français** avec `renderToString`
(construction `vite build --ssr` dans `dist-prerendu/`, effacé ensuite) et écrites dans `dist/prerendu/<accueil|amis|associations|professionnels>.html`
= `index.html` + texte complet de la page dans `#root`, titre, description, `og:*`, `canonical`, données structurées (Organization,
SoftwareApplication, FAQPage tirée des questions de la page) ; `dist/sitemap.xml` aussi (`public/robots.txt` le cite). nginx sert ces fichiers
pour ces 4 adresses (`map $uri $evly_prerendu` + `location ~ ^/(amis|associations|professionnels)?$`, mêmes en-têtes que `/index.html`, dans
`deploy/infomaniak/nginx-evly.conf` **et à la main sur le serveur**), sinon `index.html`. Pas d'hydratation : `createRoot` remplace le contenu.
`prerendu/garde.js` (lu avant l'affichage, pas de script en ligne à cause de la CSP) cache le texte prérendu et remet l'écran d'attente quand
la page ne sera pas celle-là en français (autre langue, personne connectée ou public déjà choisi sur `/`). Pendant le prérendu, `useInView`
répond « vu » (`isPrerender`, `globalThis.__EVLY_PRERENDER__`) : sinon les blocs `Reveal` resteraient transparents dans le HTML. **Tout ce que
la page d'accueil fait au premier rendu doit marcher sans `window` ni `document`** (seulement dans les effets). Le bloc Secret Santa dépend de la
date de construction.
**Versions allemande, italienne et anglaise** (même jour, `client/src/lib/landingPaths.ts`) : `/de`, `/de/freunde`, `/de/vereine`, `/de/profis` ;
`/it`, `/it/amici`, `/it/associazioni`, `/it/professionisti` ; `/en`, `/en/friends`, `/en/clubs`, `/en/professionals` (routes ajoutées dans `App.tsx`
d'après `LANDING_PAGES`). **Une adresse avec préfixe impose sa langue** (`pathLang` dans `detectLang` d'`i18n/index.ts`, sans l'enregistrer) ;
les adresses françaises gardent la langue de la personne, **sauf pour les robots** (`isCrawler` → français). Changer de langue sur une page
d'accueil mène à la même page dans l'autre langue (`setLanguage` → `landingPath`). Liens de la page vers la langue en cours (`audPath`), en
vrais `<a href>` (sélecteur de public, cartes, pied de page) et liens vers les 4 langues en bas de page. Prérendu des 16 pages
(`prerendu/<page>[-de|-it|-en].html`, `<html lang>`, `og:locale`, balises `hreflang` + `x-default` = adresse française, adresses de fichiers
rendues absolues car `/de/vereine` est à deux niveaux), sitemap avec `xhtml:link`, `map` nginx à 16 entrées. Pas encore : pages par usage.

**Parcours d'inscription** (2026-10-05, `lib/funnel.ts`) : totaux anonymes par jour dans
**PageVisit** (pages `funnel_*`, comme le compteur de la page Découvrir). Clics comptés par le site
(`countStep` dans `client/src/lib/funnel.ts` → POST /api/stats/visit, pages autorisées
`CLIENT_FUNNEL_PAGES`) : « Créer mon compte » et « Organiser une sortie » (`data-step` dans
`decouvrir.html`, bouton de `AuthPage`), lien de Plan express partagé. Comptés par le serveur
(`countFunnel`) : Plan express créé, inscription envoyée, email validé, premier Plan d'un compte.
Panneau admin `FunnelPanel` (GET /admin/funnel, 7 / 30 jours / total). Mentionné dans la politique
de confidentialité (version du 5 octobre 2026).

Chat + réactions + fils + présence gérés via socket.io
(`server/src/socket/handlers.ts`), pas via route REST. Événements clés :
`join-plan`/`leave-plan`, `send-message` (accepte parentId), `message`,
`toggle-reaction`, `reactions-updated`, `presence` / `presence-snapshot`
(rooms `circle:{id}` rejointes à la connexion selon les Cercles de
l'utilisateur), `notification` (types: new_message, mention — les autres
types de notification (new_plan, new_circle_poll, join_request,
join_accepted) sont émis directement depuis les routes REST concernées
dans `circles.ts`, pas depuis `handlers.ts` ; le type `ride` vient de
`lib/rides.ts`, `plan_member`/`plan_activity` de `lib/planNotifications.ts` ; toutes passent par
`notifyUser` de `lib/push.ts`). Le covoiturage émet aussi `rides-updated` dans la room
`plan:{id}` à chaque changement, pour que `CarpoolSection` se recharge.

**Rafraîchissement temps réel générique** (2026-09-27) : `lib/realtime.ts`
monte un middleware `broadcastWrites` sur les routeurs plans, circles et
attachments. Après **toute écriture réussie** (non-GET, statut < 400), il
émet `plan-updated {planId}` dans `plan:{id}` et/ou `circle-updated
{circleId}` dans `circle:{id}` ; la cible est résolue **avant** la route
(la ressource peut être supprimée par la requête). Les clients rechargent
eux-mêmes via les GET, donc les règles d'accès (Plan surprise, invités)
restent appliquées — ne jamais mettre de données dans ces événements.
Une nouvelle route d'écriture est couverte automatiquement si son chemin
suit les conventions (`/:id/...`) ; sinon, compléter les résolveurs.
`joinCircleRoom`/`leaveCircleRoom` tiennent les rooms `circle:*` à jour
pour les sockets déjà connectés (création, admission, départ). Côté
client : `hooks/useSocketEvent.ts` ; `DashboardPage` recharge Cercles,
liste de Plans et Plan ouvert (regroupés à 250 ms), aussi au retour sur
l'onglet (max 1×/15 s) et après une reconnexion ; un Plan ouvert qui
renvoie 404/403 se ferme avec la notification `plan_gone`. `PlanDetail`
rejoint à nouveau `plan:{id}` et recharge les messages sur `connect`
(avant, le chat restait muet après une coupure). `UpdateBanner` (monté
dans `main.tsx`) compare le script `/assets/index-*.js` chargé à celui
de la page servie (toutes les 5 min + retour sur l'onglet) et propose
« Recharger » après une mise en prod.

Dans `handlers.ts`, le handler `connection` n'est **pas** async : la
préparation de la présence (requêtes Prisma) tourne dans une promesse à
part (`presenceReady`) et les écouteurs (`join-plan`, `send-message`…)
sont enregistrés immédiatement. Ne pas remettre d'`await` avant eux : un
`join-plan` émis juste après la connexion serait perdu (bug constaté et
corrigé le 2026-09-27 — c'est le cas typique d'un invité qui arrive sur
son Plan juste après avoir accepté l'invitation).

## Sécurité (audit du 2026-10-05)

- **Un seul type de jeton ouvre une session** : `verifySessionToken` (`middleware/auth.ts`, utilisé
  par `requireAuth` et le socket) refuse tout jeton qui a un `purpose`, un `attachmentId`, un
  `planId` ou `light`. Les autres jetons signés avec `JWT_SECRET` (photo `?t=` 12 h, téléchargement,
  invité sans compte) servent uniquement à leur usage. **Tout nouveau jeton à usage précis doit
  porter un `purpose`.** (Avant cette date, l'adresse d'une photo donnait accès au compte 12 h.)
- **Une seule session par navigateur** (2026-11-01, `AuthContext`) : tous les onglets partagent `estelle_token` (localStorage). Se
  connecter avec un autre compte ou se déconnecter dans un onglet **recharge les autres** (événement `storage`, et vérification au retour
  sur l'onglet) : avant, un onglet affichait encore l'ancien compte en appelant le serveur avec le nouveau jeton. Pour tester deux comptes
  en même temps : fenêtre privée ou autre navigateur.
- **Admin vérifié en base** à chaque requête (`middleware/admin.ts`), pas d'après le jeton.
- **Sessions** (2026-11-18, `lib/sessionToken.ts`, `lib/sessions.ts`, migration `20261205100000_session_version`) : jeton de **30 jours,
  glissant** — `requireAuth` renvoie un jeton neuf dans l'en-tête **`X-Session-Token`** (exposé par CORS) dès que le jeton a plus d'un jour ;
  `services/api.ts` le garde s'il remplace celui qui a été envoyé. Avant : 7 jours sans renouvellement. **`User.sessionVersion`** écrit dans le
  jeton (`sv`, absent = 0) et vérifié par `requireAuth` et le socket (`isSessionCurrent`, cache mémoire 5 min, mis à jour aussitôt par
  `revokeAllSessions`). L'augmenter (`revokeAllSessions` : jetons refusés, PushToken du compte effacés, sockets coupés) : POST
  `/auth/logout-everywhere` (« Se déconnecter de tous les appareils » de « Mon profil », l'appareil garde sa session avec le jeton renvoyé),
  changement et réinitialisation du mot de passe, POST `/admin/users/:id/logout-everywhere` (bouton « Appareils » du panneau admin). Un 401
  de `requireAuth` porte `code: 'SESSION'` : le client efface le jeton et va sur `/auth` (`lib/session.ts`). AuthContext compare les onglets
  **par compte** (`sessionUserId`), pas par jeton (sinon chaque renouvellement rechargeait les autres onglets) ; le socket relit le jeton à
  chaque reconnexion. Les apps ≤ 1.0.58 ignorent le jeton renvoyé par le changement de mot de passe (reconnexion).
- **Réponses de l'API jamais en cache du navigateur** (2026-12-01, `server/src/index.ts`) : une réponse gardée en cache portait le jeton
  renouvelé (`X-Session-Token`) d'un compte ; un « 304 » la ressortait pour un autre compte du même appareil, qui reprenait la session du
  premier (déconnexion d'Andre, connexion d'Alain, et Andre revenait). `app.set('etag', false)` et `Cache-Control: no-store` quand une session
  est envoyée ; le client (`services/api.ts`, `isNewerSameAccount`) n'accepte un jeton renouvelé que du même compte et plus récent.
- **Session gardée aussi dans IndexedDB dans les apps** (2026-12-01, `lib/session.ts`) : le WebView d'Android n'écrit localStorage sur le
  disque que quelques secondes après un changement ; fermer l'app juste après avoir changé de compte faisait revenir l'ancien compte (et ses
  requêtes partaient avec l'ancien jeton alors que l'écran montrait le nouveau). **Toute écriture du jeton passe par `writeSessionToken`**
  (localStorage + copie IndexedDB `evly-session`), et `restoreSessionToken` remet la copie dans localStorage au lancement, avant qu'AuthContext
  lise la session. Site inchangé. Corrigé à partir de la 1.0.64.
- **Ouverture des apps** (2026-11-18) : `Home` d'`App.tsx` envoie une personne connectée vers `/dashboard`, dans les apps aussi. Du 17 au 18
  novembre (1.0.58), les apps allaient toujours sur `/auth` : chaque relance affichait la connexion alors que la session était valable.
- **Invitations par email / SMS** (`routes/invitations.ts`) : le serveur fabrique le lien et le texte
  à partir de `{ circleId | planId, guest }` (forme ancienne `{ circleCode, joinLink }` encore acceptée
  pour les apps installées, dont seuls les identifiants sont repris), expéditeur membre obligatoire,
  20 envois par jour et par compte. Ne jamais remettre un texte ou un lien venant du client dans un
  email.
- **Tout texte d'utilisateur dans le HTML d'un email passe par `escapeHtml`** (`lib/escapeHtml.ts`).
- Fichiers (`/attachments/:id/view`) : affichés « en page » seulement pour les images classiques et les
  PDF (`SAFE_INLINE_TYPES`), le reste en téléchargement ; `nosniff` partout, CSP `sandbox` sur les
  images.
- En-têtes : `helmet` sur l'API (sans CSP globale, CORP cross-origin, sans COOP — voir `index.ts`) ;
  `client/vercel.json` : nosniff, Referrer-Policy, `frame-ancestors 'none'`, X-Frame-Options,
  Permissions-Policy. Une CSP complète du site reste à faire (connexion Google, polices).
- Redirection après connexion (`AuthPage`, `?redirect=`) : chemin interne uniquement, ni `//`, ni `\`.
- **Audit du 2026-10-24** : (1) **valeurs reçues toujours vérifiées en texte avant une recherche Prisma** — un objet
  (`{"token": {"not": ""}}`) devient un filtre : `/auth/reset-password` et `/auth/verify-email` (`findFirst` sur le jeton)
  permettaient de prendre un compte ayant une réinitialisation ou une validation en cours. Toute nouvelle route qui cherche
  avec une valeur du corps : `typeof … === 'string'`. Paramètres d'adresse sans objets (`app.set('query parser', 'simple')`),
  identifiants des événements socket contrôlés. (2) Dépendances mises à jour (proxy-addr, nodemailer 10, multer, body-parser,
  sharp 0.35, follow-redirects). (3) Miniatures à largeurs fixes (`THUMB_WIDTHS`), `limitInputPixels`. (4) Serveur sur
  127.0.0.1 (`HOST` dans app.env), SSH root fermé (`/etc/ssh/sshd_config.d/10-evly-no-root.conf`), nginx : **CSP complète** sur
  `index.html` (Google Identity Services, polices Google, api.evly.ch ; **à compléter pour tout nouveau domaine externe** chargé par
  le site), HSTS, `server_tokens off`, TLS 1.2+.
- Restent (moyen, non exploitables ici) : `uuid` via firebase-admin / @capacitor/cli, et
  `react-router` (redirection par `\`, neutralisée ci-dessus) — mise à jour majeure nécessaire.

## Conformité (audit du 2026-11-24)

Demande de l'utilisateur après une vidéo sur les règles des apps (résiliation, emails, polices Google, session replay, âge) :
- **Polices servies par evly.ch** : Fraunces et Inter (woff2, latin + latin-ext, SIL OFL) dans `client/public/fonts/` avec
  `fonts.css` ; `index.html` et `decouvrir*.html` ne chargent plus rien chez Google (fonts.googleapis.com / fonts.gstatic.com retirés de
  la CSP nginx, dans `deploy/infomaniak/nginx-evly.conf` **et à la main sur le serveur**). **Ne jamais remettre de police ou de script
  externe chargé à l'ouverture d'une page.**
- **Bouton Google du site chargé au toucher** (`GoogleWebButton`) : notre bouton d'abord ; au toucher, le script Google Identity Services
  se charge, `prompt()` propose le compte, et le bouton officiel prend la place du nôtre (`auth.page.googleTapAgain`).
- **Désinscription en un clic** des résumés envoyés sans action de la personne (résumé hebdomadaire, résumé du lundi du cockpit) :
  `lib/unsubscribe.ts` (jeton signé `purpose: 'unsubscribe'`, sans durée, `kind` `digest` | `cockpit:<orgId>`), `routes/unsubscribe.ts`
  sur `/api/unsubscribe` (GET `/info`, POST), page publique **`/desinscription?t=`** (`UnsubscribePage`, un bouton : les messageries
  ouvrent parfois les liens toutes seules), en-têtes `List-Unsubscribe` / `List-Unsubscribe-Post` (RFC 8058). Lien dans le pied
  (`notificationFooter(kind, locale, unsubscribeUrl)`, clé `common.unsubscribe` des emails). **Tout nouvel email régulier envoyé sans
  action de la personne doit porter ce lien et ces en-têtes.**
- **Identité de l'éditeur** : `LEGAL_LINE` (« EvLY · André Martins · Genève (Suisse) · info@evly.ch ») ajoutée en bas de **chaque**
  email par `withLegalLine` (`lib/mailer.ts`) ; page publique **`/mentions-legales`** (`LegalNoticePage`, textes `i18n/<langue>/legal.ts` :
  éditeur André Martins, Genève, Suisse ; contact info@evly.ch ; hébergeur Infomaniak Network SA, Les Acacias), liée depuis le pied du
  site, la page de connexion, le menu ☰ et la politique de confidentialité (responsable nommé, version du 24 novembre 2026).
- **Âge minimum 16 ans** : case obligatoire « J'ai 16 ans ou plus » dans le formulaire d'inscription (`ageConfirmed: true` ; le serveur
  refuse `ageConfirmed: false`) et dans la fenêtre des conditions d'utilisation (`TermsText.age`), que voit tout nouveau compte (email,
  Google, Apple). Pas de date de naissance demandée.
- Pas de « résilier en 3 clics » à faire tant qu'EvLY est gratuit (suppression du compte : menu ☰ → Mon profil → Supprimer mon compte) ;
  **à prévoir avec l'offre payante** (bouton « Résilier » direct). Aucun outil de session replay ni de statistiques externe : à garder ainsi.

## Déploiement

> **Depuis le 2026-10-11, EvLY est hébergé en Suisse chez Infomaniak** (VPS Lite `evly-prod`, Ubuntu 24.04,
> 2 vCPU / 4 Go, IP **179.237.127.103**) : nginx sert **www.evly.ch** (site, ex-Vercel) et **api.evly.ch** (API +
> socket.io, ex-Railway), Node 22 (service systemd `evly-api`, `ENABLE_CRON=true`), **PostgreSQL 18 local** (base
> `evly`), certificats Let's Encrypt (certbot, renouvellement automatique), sauvegarde quotidienne `pg_dump` à 3 h 15
> (`/srv/evly/backups`, 14 jours), copiée chaque nuit à 3 h 45 avec les fichiers vers **Swiss Backup** (S3, bucket
> `evly-sauvegardes`, base gardée 30 jours, `deploy/infomaniak/offsite.sh`). **Emails** : SMTP Infomaniak
> (`noreply@evly.ch`, mot de passe d'appareil « Serveur EvLY », variables `SMTP_*` dans app.env ; Resend supprimé). Tout est dans **`deploy/infomaniak/`**
> (LISEZMOI). Accès depuis le Mac : clé **`~/.ssh/evly_infomaniak`**, `ubuntu@179.237.127.103` (sudo) ou
> `evly@…` (mises en ligne). **Mettre en ligne** = pousser sur `main` **puis**
> `ssh -i ~/.ssh/evly_infomaniak evly@179.237.127.103 'bash /srv/evly/app/deploy/infomaniak/deploy.sh'`
> (git reset sur origin/main, `prisma migrate deploy` — plus jamais `db push` —, builds, redémarrage) : **plus de
> déploiement automatique**. Migrations Prisma de production : la base est sur le serveur, appliquées par deploy.sh.
> Secrets : `/etc/evly/app.env` (repris de Railway) et `/etc/evly/database.env` — ne jamais afficher leurs valeurs.
> Pare-feu : Ubuntu (ufw) **et** pare-feu du Manager Infomaniak (ports 22, 80, 443 seulement).
> **Compression gzip** (2026-10-24) : activée dans `/etc/nginx/nginx.conf` (`gzip_types` JS, CSS, JSON, SVG ; ancienne config
> `nginx.conf.avant-gzip`), aussi appliquée par `provision.sh`. Sans elle, le script du site faisait 1,9 Mo au lieu de 540 Ko.
> **Domaine evly-app.com** (2026-12-06, acheté chez Infomaniak pour un futur domaine principal en .com, l'app ne visant pas que la Suisse) :
> pour l'instant **simple redirection temporaire (302) vers `https://www.evly.ch`, chemin compris** — DNS A `evly-app.com` et `www` →
> 179.237.127.103, fichier nginx à part `/etc/nginx/sites-available/evly-app.conf` (copie : `deploy/infomaniak/nginx-evly-app.conf`),
> certificat Let's Encrypt par webroot (`/var/www/letsencrypt`) avec `renewal-hooks/deploy/reload-nginx.sh`. **302 et non 301** : le sens
> s'inversera (evly.ch → evly-app.com) et une 301 gardée par les navigateurs ferait boucler. Bascule complète prévue plus tard (CORS,
> `publicOrigin`, textes ×4, OAuth Google, liens d'application, stores…) ; **evly.ch et `api.evly.ch` ne seront jamais abandonnés**
> (apps installées, QR codes imprimés, liens des emails).
> **Plus rien chez Railway** : le relais vers api.evly.ch pour les apps antérieures à la 1.0.13 (`server/relay.js`) et le
> projet « radiant-spontaneity » ont été supprimés le 2026-10-18 (journaux HTTP : plus aucune app ne passait par lui ;
> politique de confidentialité mise à jour le même jour). Le 2026-10-11 : projet Vercel supprimé, dossier `estelle` effacé chez Cloudinary (compte partagé avec
> une autre app de l'utilisateur, garder le reste), compte Resend et ses DNS supprimés, **service Postgres de Railway
> supprimé**.
> Le texte ci-dessous décrit l'ancienne installation (Vercel / Railway), gardé pour l'historique.

- **Frontend** : Vercel, domaine principal **www.evly.ch** (evly.ch redirige
  dessus en 308) — migration terminée le 2026-08-23 (nom acheté sur
  Infomaniak). **estelle.fan a été coupé** à la demande de l'utilisateur
  (2026-08-23) : retiré de `allowedOrigins` dans `server/src/index.ts`, et
  retiré des Origines JavaScript autorisées du client OAuth Google "Estelle
  Web" (Google Cloud Console → le projet s'appelle encore "Estelle" côté
  Google, pas renommé). Le domaine doit aussi être retiré manuellement du
  projet Vercel (Settings → Domains) si ce n'est pas déjà fait — je n'ai
  pas d'accès CLI pour le confirmer. Ancien domaine junto-appli.vercel.app
  encore autorisé en CORS. Déploiement probablement automatique sur push
  GitHub (non confirmé par CLI — vérifier le dashboard si besoin).
  DNS chez Infomaniak (nameservers ns11/ns12.infomaniak.ch) : `evly.ch` (A
  → 216.198.79.1), `www.evly.ch` (CNAME → Vercel), `resend._domainkey`,
  `rsend`, `send` (CNAME, pour Resend — voir plus bas). Le domaine a aussi
  des enregistrements "Messagerie" auto-générés par Infomaniak (MX,
  `20260823._domainkey`, SPF `include:spf.infomaniak.ch`, SRV imap/pop3,
  autoconfig/autodiscover) : sans rapport avec l'app, ne pas y toucher.
- **Emails (Resend)** : domaine `evly.ch` ajouté et vérifié sur Resend
  (DKIM via `resend._domainkey` + CNAME `rsend`/`send`). `FROM_EMAIL` sur
  Railway mis à jour vers `EvLY <noreply@evly.ch>`. L'ancien domaine
  `estelle.fan` reste vérifié sur Resend en parallèle si besoin de
  rollback.
- **Backend** : Railway, projet "radiant-spontaneity" (workspace
  andrenakamoto), services "Postgres" et "Junto".
  URL : https://junto-production-8ded.up.railway.app (health check /health).
  Déploiement automatique sur push vers `main` (confirmé le 2026-08-23).
  Le CLI Railway est disponible ; pour s'y relier dans une nouvelle session :
  `railway link -p radiant-spontaneity` puis `railway service Junto`. Lire
  des noms de variables est possible
  (`railway variables --kv | grep -oE "^[A-Z_]+="`), lire leurs **valeurs**
  est bloqué par la sécurité de l'agent (normal, ne pas contourner).
- CORS whitelist codée en dur dans `server/src/index.ts` (allowedOrigins).
- Variables d'env clés (jamais commiter les valeurs réelles) : DATABASE_URL,
  JWT_SECRET, CLIENT_URL, APP_URL, VITE_API_URL, VITE_SOCKET_URL,
  VITE_GOOGLE_CLIENT_ID, RESEND_API_KEY, FROM_EMAIL, credentials
  Cloudinary/Twilio/Google OAuth. Toutes déjà configurées sur Railway ;
  `ENABLE_CRON` n'est **pas** nécessaire sur Railway (`RAILWAY_ENVIRONMENT_NAME`
  suffit à activer les crons).

## Chantiers en cours / à ne pas toucher sans demander

- **PWA (version installable du site)** : `client/icons/`,
  `client/public/manifest.webmanifest` — non branchée (manifest pas lié dans
  `index.html`, chemins d'icônes `../icons/...` hors de `public/`). Ne pas
  la brancher sans demander. Anciens fichiers logo `client/public/logo_estelle.png`
  et `client/public/logo.svg` : plus référencés nulle part depuis le
  rebranding, laissés en place au cas où, à supprimer si l'utilisateur confirme.
- **Notifications push des apps** : en place depuis le 2026-10-01 (voir
  « Apps Android / iOS »). Pas de Web Push sur le site (il faudrait brancher
  la PWA ci-dessus).

## Tests

- `cd server && npm test` (Vitest). Couvre uniquement la logique pure sans
  DB pour l'instant : répartition des dépenses + simplification des dettes
  (`lib/expenses.test.ts`), formatage iCal (`lib/ical.test.ts`). Pas de
  tests d'intégration API/DB commités.
- **Tester contre une base jetable (méthode validée le 2026-09-27)** :
  Docker Desktop est installé sur le Mac (éteint par défaut — `open -a
  Docker`). `docker run -d --rm --name evly-test-pg -e POSTGRES_PASSWORD=test
  -e POSTGRES_DB=evly_test -p 55432:5432 postgres:16-alpine`, puis
  **toujours** préfixer les commandes de
  `DATABASE_URL=postgresql://postgres:test@localhost:55432/evly_test` (la
  variable d'env prime sur `server/.env` — vérifier avec `npx prisma
  migrate status` que la datasource affichée est bien `localhost:55432`
  avant toute écriture). `npx prisma migrate deploy` applique tout
  l'historique sur la base vierge. Serveur : même préfixe +
  `JWT_SECRET=test-secret PORT=3999 npx ts-node-dev --transpile-only
  src/index.ts` (tokens de test signés avec ce secret). Client :
  `VITE_API_URL=http://localhost:3999/api VITE_SOCKET_URL=http://localhost:3999
  npx vite` puis Playwright avec `estelle_token` injecté dans
  localStorage. Arrêter le conteneur et quitter Docker ensuite.
- Pas de tests côté client pour l'instant.

## Consignes de travail

- Toujours écrire les textes UI, messages de commit et communications en
  français.
- **Emails à préparer** (partenaires, associations, prospection) : toujours des **brouillons dans l'app Mail du Mac**, compte
  **info@evly.ch** (AppleScript : `make new outgoing message` avec `sender:"info@evly.ch"`, `visible:false`, puis `save`), **jamais
  dans Gmail**, et jamais envoyés : l'utilisateur les relit et les envoie lui-même.
- **Formulaire incomplet** (2026-10-20) : jamais de bouton qui « ne fait rien ». Un champ manquant affiche un
  message en rouge (`common.required.*` dans les dictionnaires, ou un texte d'explication sous un bouton grisé), et
  l'erreur du serveur s'affiche aussi (`catch` → `err.response.data.error`).
- Respecter le vocabulaire métier : Cercle, événement (« Plan » dans le code), Membre, Créateur.
- Ne pas committer/pusher sans confirmation explicite. Une fois confirmé,
  préférer plusieurs commits courts et cohérents (un par feature/fix) avec
  suffixe Co-Authored-By, plutôt qu'un seul gros commit.
- Avant toute modification du schema Prisma : voir la section "Base de
  données" ci-dessus, c'est le point le plus sensible du projet.
- Il y a des dossiers générés non commités par défaut : `client/android/`,
  `client/ios/`, `client/dist/`, `node_modules`, `server/dist/` — normal, ne
  pas s'inquiéter s'ils apparaissent modifiés/untracked (voir aussi la
  section "chantiers en cours" pour android/ios/icons spécifiquement).
- **Tenir ce fichier à jour** : à chaque changement structurel notable
  (nouvelle feature majeure, changement de modèle de données, changement de
  process de déploiement, nouvelle contrainte découverte), mettre à jour la
  section concernée ici plutôt que de laisser l'info uniquement dans
  l'historique de conversation.
