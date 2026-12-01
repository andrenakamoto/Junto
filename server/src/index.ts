import 'dotenv/config';
import { sendDeletionNotices } from './lib/planLifecycle';
import { notifyUser } from './lib/push';
import helmet from 'helmet';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import authRoutes from './routes/auth';
import circlesRoutes from './routes/circles';
import plansRoutes from './routes/plans';
import adminRoutes from './routes/admin';
import invitationsRoutes from './routes/invitations';
import attachmentsRoutes from './routes/attachments';
import ridesRoutes from './routes/rides';
import statsRoutes from './routes/stats';
import pushRoutes from './routes/push';
import inviteRoutes from './routes/invite';
import shareRoutes from './routes/share';
import moderationRoutes from './routes/moderation';
import suggestionRoutes from './routes/suggestions';
import expressPlanRoutes from './routes/express';
import { deleteExpiredOnlineSantas } from './lib/santaOnline';
import { translateErrors } from './lib/i18n';
import quizScreenRoutes from './routes/quizScreen';
import muteRoutes from './routes/mutes';
import photoRoutes from './routes/photos';
import circleChatRoutes from './routes/circleChat';
import capsuleRoutes from './routes/capsules';
import albumRoutes from './routes/albums';
import unsubscribeRoutes from './routes/unsubscribe';
import supplierBookRoutes from './routes/supplierBook';
import equipmentRoutes from './routes/equipment';
import { sendEquipmentReminders } from './lib/equipment';
import organisationRoutes from './routes/organisations';
import orgAdminRoutes from './routes/orgAdmins';
import { sendSupplierReminders } from './lib/suppliers';
import { capsuleTick } from './lib/capsule';
import { albumTick } from './lib/albums';
import contactRoutes from './routes/contacts';
import availabilityRoutes from './routes/availability';
import discoverRoutes from './routes/discover';
import adminDiscoverRoutes from './routes/adminDiscover';
import { ensureDiscoverSources } from './lib/discover/defaults';
import { syncDueSources } from './lib/discover/sync';
import { setupSocketHandlers } from './socket/handlers';
import prisma from './lib/prisma';
import { refreshPhoneUsers } from './lib/notificationPrefs';
import { sendPlanReminders, sendWeeklyDigest, deleteExpiredPlans } from './lib/reminders';
import { sendCockpitDigests } from './lib/cockpitDigest';
import { sendSantaReminders } from './lib/secretSanta';
import { endDueWordGames } from './lib/wordGame';
import { sendShiftReminders } from './lib/volunteers';
import { sendTaskReminders } from './lib/tasks';
import { sendProgramReminders } from './lib/program';
import { mysteryTick } from './lib/mystery';
import { sendTransitReminders } from './lib/transit';
import { finalizeDueMatches, sendMatchReminders } from './lib/matchPoll';
import { spawnRecurringPlans } from './lib/recurrence';
import { createPlanInCircle } from './routes/circles';
import { encryptLegacyMessages } from './lib/messageBackfill';
import { deleteExpiredPolls, sendPollReminders } from './lib/pollCleanup';
import { deleteOrphanLightUsers } from './lib/lightGuest';
import { deleteExpiredCircleMessages } from './lib/circleChat';

process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[uncaughtException]', err);
});

// Migration de domaine terminée (estelle.fan -> evly.ch, 2026-08-23) :
// estelle.fan a été volontairement coupé (CORS, OAuth Google, domaine
// Vercel) à la demande de l'utilisateur.
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'https://junto-appli.vercel.app',
  'https://evly.ch',
  'https://www.evly.ch',
  'capacitor://localhost',
  'https://localhost',
  'http://localhost',
];

const corsOptions = {
  origin: (origin: string | undefined, cb: (e: Error | null, ok?: boolean) => void) => {
    if (!origin || allowedOrigins.includes(origin)) cb(null, true);
    else cb(new Error(`CORS bloqué: ${origin}`));
  },
  credentials: true,
  // Session glissante : le client lit le jeton renouvelé (lib/sessionToken.ts)
  exposedHeaders: ['X-Session-Token'],
};

const app = express();
// Railway est un unique reverse proxy devant l'app — fait confiance au
// premier hop pour X-Forwarded-For, sinon express-rate-limit ne peut pas
// identifier les IP correctement (et applique la limite à tout le monde
// comme si c'était une seule et même IP).
app.set('trust proxy', 1);
// Paramètres d'adresse : texte ou liste de textes, jamais d'objet (?token[not]=x deviendrait un filtre Prisma)
app.set('query parser', 'simple');
// Réponses de l'API jamais gardées par le navigateur (2026-12-01) : une réponse en cache portait l'en-tête X-Session-Token
// (jeton renouvelé) d'un compte ; ressortie par un « 304 Not Modified » pour un autre compte connecté sur le même appareil,
// elle lui remettait la session du premier (déconnexion qui semblait ne pas marcher). Plus d'ETag sur les réponses de
// l'API (les fichiers servis par sendFile gardent les leurs) et `no-store` dès qu'une session est envoyée.
app.set('etag', false);
app.use((req, res, next) => {
  if (req.headers.authorization) res.setHeader('Cache-Control', 'no-store');
  next();
});
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: corsOptions });

// En-têtes de sécurité (nosniff, HSTS, pas d'intégration dans un cadre…). Pas de CSP globale :
// l'API sert aussi la page d'aperçu des invitations (routes/share.ts, l'index.html du site) ; CORP en
// cross-origin car les photos sont affichées sur www.evly.ch et dans les apps ; pas de COOP (connexion
// Google dans une fenêtre).
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginOpenerPolicy: false,
}));
app.use(cors(corsOptions));
app.use(express.json());
// Messages d'erreur dans la langue de l'app (lib/i18n.ts)
app.use(translateErrors);

app.get('/health', (_req, res) => res.status(200).json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/circles', circlesRoutes);
app.use('/api/plans', plansRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/invitations', invitationsRoutes);
app.use('/api/attachments', attachmentsRoutes);
app.use('/api/rides', ridesRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/invite', inviteRoutes);
app.use('/api/share', shareRoutes);
app.use('/api/moderation', moderationRoutes);
app.use('/api/suggestions', suggestionRoutes);
app.use('/api/express', expressPlanRoutes);
app.use('/api/mutes', muteRoutes);
app.use('/api/photos', photoRoutes);
app.use('/api/circle-chat', circleChatRoutes);
app.use('/api/capsules', capsuleRoutes);
app.use('/api/albums', albumRoutes);
app.use('/api/unsubscribe', unsubscribeRoutes);
app.use('/api/suppliers', supplierBookRoutes);
app.use('/api/equipment', equipmentRoutes);
// Administrateurs et départs (avant le routeur principal des Organisations)
app.use('/api/organisations', orgAdminRoutes);
app.use('/api/organisations', organisationRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/discover', discoverRoutes);
app.use('/api/admin/discover', adminDiscoverRoutes);
app.use('/api/quiz-screen', quizScreenRoutes);

app.set('io', io);
setupSocketHandlers(io);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[error]', err);
  res.status(500).json({ error: 'Erreur serveur' });
});

// En local, une base pointée sur l'environnement partagé ne doit pas être
// mutée à chaque démarrage du serveur (suppression de plans, envoi d'emails).
// Production chez Infomaniak : ENABLE_CRON=true (deploy/infomaniak/evly-api.service). Railway : actif tant que
// RAILWAY_ENVIRONMENT_NAME existe, sauf ENABLE_CRON=false — pendant la migration, l'ancien serveur Railway branché
// sur la base suisse ne doit pas envoyer les rappels en double. Un `npm run dev` local n'a ni l'un ni l'autre.
const cronEnabled = process.env.ENABLE_CRON === 'true'
  || (!!process.env.RAILWAY_ENVIRONMENT_NAME && process.env.ENABLE_CRON !== 'false');

if (cronEnabled) {
  // Plans récurrents : le Plan suivant est créé avant la suppression des Plans passés
  const hourlyPlans = async () => { await spawnRecurringPlans(app, createPlanInCircle); await deleteExpiredPlans(); };
  hourlyPlans();
  setInterval(hourlyPlans, 60 * 60 * 1000);
  // Le Plan suivant d'une série apparaît au plus 5 minutes après le début du Plan (pas une heure plus tard)
  setInterval(() => spawnRecurringPlans(app, createPlanInCircle), 5 * 60 * 1000);

  sendPlanReminders();
  setInterval(sendPlanReminders, 15 * 60 * 1000);
  // Père Noël secret : rappel une semaine avant l'échange (cadeaux pas encore prêts)
  sendSantaReminders(io);
  setInterval(() => sendSantaReminders(io), 60 * 60 * 1000);
  // Match de groupe : rappel la veille de l'échéance à ceux qui n'ont pas joué
  setInterval(() => sendMatchReminders(io), 60 * 60 * 1000);
  // Match de groupe : à l'échéance, le gagnant (le plus de oui) est annoncé
  finalizeDueMatches(io);
  setInterval(() => finalizeDueMatches(io), 15 * 60 * 1000);
  // Capsules temporelles : scellage, rappel une semaine avant, ouverture, effacement 30 jours après
  capsuleTick(io);
  setInterval(() => capsuleTick(io), 60 * 60 * 1000);
  // Albums souvenirs : suivent leur Plan, préviennent 3 jours avant l'effacement, effacés 30 jours après la soirée
  albumTick(io);
  setInterval(() => albumTick(io), 60 * 60 * 1000);
  // Bénévoles : rappel une heure avant la prise de poste
  sendShiftReminders(io);
  setInterval(() => sendShiftReminders(io), 5 * 60 * 1000);
  // Tâches : rappel deux jours avant l'échéance (à partir de 9 h)
  setInterval(() => sendTaskReminders(io), 60 * 60 * 1000);
  // Fournisseurs : acompte ou solde à payer dans les 3 jours, devis à relancer après 7 jours (à partir de 9 h)
  setInterval(() => sendSupplierReminders(io), 60 * 60 * 1000);
  // Déroulé : rappel aux responsables 10 minutes avant leur moment
  setInterval(() => sendProgramReminders(io), 5 * 60 * 1000);
  // Plan mystère : indices et dévoilement à l'heure prévue
  mysteryTick(io);
  setInterval(() => mysteryTick(io), 5 * 60 * 1000);
  // Transports publics : rappel 30 minutes avant un voyage partagé
  setInterval(() => sendTransitReminders(io), 5 * 60 * 1000);
  // Le mot piège : fin des parties à l'heure choisie
  setInterval(() => endDueWordGames(io), 60 * 1000);

  sendWeeklyDigest();
  setInterval(sendWeeklyDigest, 60 * 60 * 1000);
  // Matériel pas rendu : rappel le lendemain de la fin du Plan
  sendEquipmentReminders(io);
  setInterval(() => sendEquipmentReminders(io), 60 * 60 * 1000);
  // Cockpit des Organisations : résumé du lundi à la direction et aux administrateurs
  sendCockpitDigests();
  setInterval(() => sendCockpitDigests(), 60 * 60 * 1000);

  deleteExpiredPolls();
  setInterval(deleteExpiredPolls, 60 * 60 * 1000);
  // Discussion des Cercles : messages de plus de 7 jours effacés (photos comprises)
  const cleanCircleChat = () => deleteExpiredCircleMessages().catch(e => console.error('[circle chat cleanup]', e));
  cleanCircleChat();
  setInterval(cleanCircleChat, 60 * 60 * 1000);
  // « Dispo » : déclarations expirées effacées (rien n'est gardé)
  const cleanAvailability = () => prisma.availability.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(e => console.error('[availability cleanup]', e));
  cleanAvailability();
  setInterval(cleanAvailability, 60 * 60 * 1000);
  deleteOrphanLightUsers();
  setInterval(deleteOrphanLightUsers, 60 * 60 * 1000);
  // Secret Santa en ligne (abandonné le 2026-11-17) : les tirages restants sont effacés (lib/santaOnline.ts)
  deleteExpiredOnlineSantas();
  setInterval(deleteExpiredOnlineSantas, 60 * 60 * 1000);

  sendPollReminders();
  setInterval(sendPollReminders, 15 * 60 * 1000);
  // Plans supprimés dans 4 heures : notification aux « Je suis in » (lib/planLifecycle.ts)
  const deletionNotices = () => sendDeletionNotices(io, notifyUser).catch(e => console.error('[deletion notice]', e));
  deletionNotices();
  setInterval(deletionNotices, 15 * 60 * 1000);
  // Découvrir : agendas deux fois par jour, OpenStreetMap une fois par semaine, événements passés effacés (lib/discover/sync.ts)
  const discoverSync = () => syncDueSources().catch(e => console.error('[discover sync]', e));
  setTimeout(discoverSync, 60 * 1000);
  setInterval(discoverSync, 60 * 60 * 1000);
} else {
  console.log('[cron] Désactivé en local. Active avec ENABLE_CRON=true si besoin.');
}

const PORT = process.env.PORT || 3001;
// En production, HOST=127.0.0.1 (/etc/evly/app.env) : seul nginx atteint le serveur
const HOST = process.env.HOST || '0.0.0.0';
httpServer.listen(Number(PORT), HOST, async () => {
  console.log(`Server running on ${HOST}:${PORT}`);
  try {
    await prisma.$connect();
    console.log('[db] Connexion base de donnees OK');
    encryptLegacyMessages().catch(e => console.error('[messageCrypto] chiffrement des anciens messages', e));
    ensureDiscoverSources().catch(e => console.error('[discover] sources par défaut', e));
    // Téléphones enregistrés pour le push (emails en secours pour les comptes « push » sans l'app)
    await refreshPhoneUsers();
    setInterval(refreshPhoneUsers, 10 * 60 * 1000);
  } catch (e) {
    console.error('[db] Echec connexion base de donnees:', e);
  }
});
