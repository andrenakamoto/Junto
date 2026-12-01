import { Router } from 'express';
import { orgPlanAllows } from '../lib/orgPermissions';
import { DESCRIPTION_MAX, parseRichInput, stripFormatting } from '../lib/richText';
import { canProposeToCircles, parseAllowCirclePlans, sourceCardFor } from '../lib/planSource';
import { visibleSince } from '../lib/planLifecycle';
import { lockEndedPlans, planRouterLock } from '../lib/planLifecycle';
import { planLastActivity } from '../lib/planOrder';
import { escapeHtml } from '../lib/escapeHtml';
import prisma from '../lib/prisma';
import { isCircleManager } from '../lib/circleRoles';
import { parseLocale, requestLocale } from '../lib/i18n';
import { mail } from '../lib/emailText';
import { isMuted } from '../lib/mutes';
import { buildPlanRecapPdf, canDownloadRecap } from '../lib/planRecap';
import { purgePlanFiles } from '../lib/storage';
import { mintMediaToken } from '../lib/mediaToken';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { computeByCurrency, parseCurrency } from '../lib/expenses';
import { icsEscape, icsDate, icsEventTimes } from '../lib/ical';
import { resend, FROM_EMAIL, APP_URL, notificationFooter } from '../lib/mailer';
import { removeUserFromRides } from '../lib/rides';
import { notifyUser } from '../lib/push';
import { nextNudgeAt, pendingMembers } from '../lib/planPending';
import { prepareCancelNotice } from '../lib/planCancel';
import { canSeeMembers, forViewer, managedCircleIds, maskMembers, parseMembersVisibility } from '../lib/memberPrivacy';
import { getPlanAccess, visiblePlansWhere, guestIdsAmong, planCircleIds, exclusionsFor, hideReservedList } from '../lib/planAccess';
import { parseEnabledFeatures, parseDeletionMode, parseDisabledFeatures, parseEditMode, parseImportantInfo, parseImportantInfoMode, IMPORTANT_INFO_MAX, isFeatureDisabled, FEATURE_DISABLED_ERROR, parseFilesMode, parseGuestInviteMode, enableCircleTools } from '../lib/settings';
import { broadcastWrites, resolvePlanWrite } from '../lib/realtime';
import crypto from 'crypto';
import { withPlainContent } from '../lib/messageCrypto';
import { messageInclude } from '../lib/messageInclude';
import { isPlanSection, markAllSeen, markSectionSeen, previousSeen, unseenCounts, unseenDetails } from '../lib/planActivity';
import { notifyMembershipChange, rsvpChange } from '../lib/planNotifications';
import { wantsEmail } from '../lib/notificationPrefs';

// « Qui apporte quoi ? » : longueur du texte, quantité facultative en texte libre
const ITEM_LABEL_MAX = 100;
const ITEM_QUANTITY_MAX = 30;
const cleanQuantity = (v: unknown) => typeof v === 'string' && v.trim() ? v.trim().slice(0, ITEM_QUANTITY_MAX) : null;

import { parseRecurrenceInput, skipOccurrence } from '../lib/recurrence';
import { createPlanInCircle } from './circles';
import volunteerRoutes from './volunteers';
import taskRoutes from './tasks';
import supplierRoutes from './suppliers';
import { planEquipmentRoutes } from './equipment';
import programRoutes from './program';
import ideaRoutes from './ideas';
import mysteryRoutes from './mystery';
import { canInviteGuests, GUEST_ORDER } from '../lib/planInvites';
import { canPublishPlan, publishBlocker, publishPlan, refreshPlanDiscover, unpublishPlan } from '../lib/discover/planPublish';
import transitRoutes from './transit';
import secretSantaRoutes from './secretSanta';
import { santaDateError } from '../lib/secretSanta';
import { removeFromPlanGames } from '../lib/planGames';
import { hasFreeSpot, occupiedCount, promoteFromWaitlist } from '../lib/waitlist';
import { parseCompanionsMax, parsePartySize } from '../lib/party';
import killerRoutes from './killer';
import quizRoutes from './quiz';
import teamsRoutes from './teams';
import scoreRoutes from './scores';
import giftPotRoutes from './giftPot';
import wordGameRoutes from './wordGame';
import matchPollRoutes from './matchPoll';
import wheelRoutes from './wheel';
import assemblyRoutes from './assembly';
import planSummaryRoutes from './planSummary';
import { removeUserFromShifts } from '../lib/volunteers';
const router = Router();
const GUESTS_RESERVED_ERROR = 'Les invitations de personnes extérieures sont réservées au créateur de l’événement et aux organisateurs du Cercle';
router.use(requireAuth as any);
// Plan terminé (lib/planLifecycle.ts) : lecture seule pendant les 24 h qui précèdent sa suppression
router.use(lockEndedPlans(resolvePlanWrite, planRouterLock));
router.use(broadcastWrites(resolvePlanWrite));
// Planning des bénévoles (/:id/shifts, /shifts/…)
router.use(volunteerRoutes);
router.use(taskRoutes);
router.use(supplierRoutes);
router.use(planEquipmentRoutes);
router.use(programRoutes);
router.use(ideaRoutes);
router.use(mysteryRoutes);
router.use(transitRoutes);
// Père Noël secret (/:id/santa…), Killer (/:id/killer…), équipes (/:id/teams…), cagnotte (/:id/pot…)
router.use(secretSantaRoutes);
router.use(killerRoutes);
router.use(quizRoutes);
router.use(teamsRoutes);
router.use(scoreRoutes);
router.use(giftPotRoutes);
// Le mot piège (/:id/words…)
router.use(wordGameRoutes);
// Match de groupe (/:id/matches, /matches/…)
router.use(matchPollRoutes);
router.use(planSummaryRoutes);
// « Qui s'y colle ? » (/:id/wheels, /wheels/…)
router.use(wheelRoutes);
// Assemblée (/:id/assembly…, /assembly/…)
router.use(assemblyRoutes);

const MAX_PLAN_DURATION_MS = 21 * 24 * 60 * 60 * 1000; // 3 semaines

async function assertPlanMember(userId: string, planId: string): Promise<boolean> {
  const m = await prisma.planMember.findUnique({
    where: { userId_planId: { userId, planId } },
  });
  return !!m;
}

const planInclude = {
  creator: { select: { id: true, pseudo: true } },
  // Les autres membres voient le pseudo et le prénom, jamais le nom de famille
  members: { include: { user: { select: { id: true, pseudo: true, firstName: true } } }, orderBy: { joinedAt: 'asc' as const } },
  deleteVotes: { include: { user: { select: { id: true, pseudo: true } } } },
  polls: { include: { options: { include: { votes: true } } }, orderBy: { createdAt: 'asc' as const } },
  // Liste d'attente (Plan complet), dans l'ordre d'inscription
  waitlist: { select: { userId: true, createdAt: true, user: { select: { id: true, pseudo: true, firstName: true } } }, orderBy: { createdAt: 'asc' as const } },
  items: { orderBy: { id: 'asc' as const } },
  changeLogs: { orderBy: { changedAt: 'asc' as const }, include: { changedBy: { select: { id: true, pseudo: true } } } },
  // Jamais l'URL Cloudinary : le client affiche via /api/attachments/:id/view + mediaToken
  attachments: {
    // Sans les photos des propositions de match (elles appartiennent au match)
    where: { matchOption: null, section: null, NOT: [{ name: { startsWith: 'match-' } }, { name: { startsWith: 'quiz-' } }] },
    select: { id: true, name: true, mimeType: true, size: true, uploadedBy: true, createdAt: true },
    orderBy: { createdAt: 'asc' as const },
  },
  // Personnes retirées du Plan : bloquées comme une exclusion, jamais montrées comme « Caché à… »
  exclusions: { where: { removed: false }, include: { user: { select: { id: true, pseudo: true } } } },
  // Plan pour plusieurs Cercles : les Cercles réunis (en plus de celui du Plan)
  circle: { select: { id: true, name: true, color: true } },
  extraCircles: { select: { circle: { select: { id: true, name: true, color: true } } } },
};

// Ajoute `isGuest` à chaque membre (invité externe = membre d'aucun des Cercles du Plan)
async function withGuestFlags<T extends { id: string; circleId: string; members: { userId: string }[] }>(plan: T) {
  const guests = await guestIdsAmong(await planCircleIds(plan), plan.members.map(m => m.userId));
  return { ...plan, members: plan.members.map(m => ({ ...m, isGuest: guests.has(m.userId) })) };
}

function sameMinute(a: Date | null, b: Date | null): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return Math.floor(a.getTime() / 60000) === Math.floor(b.getTime() / 60000);
}

// Un sondage anonyme masque l'identité des votants (sauf la sienne propre)
function anonymizePoll(poll: any, userId: string) {
  if (!poll?.anonymous) return poll;
  return {
    ...poll,
    options: poll.options.map((o: any) => ({
      ...o,
      votes: o.votes.map((v: any, i: number) => (v.userId === userId ? v : { ...v, userId: `anon-${i}` })),
    })),
  };
}

function anonymizePlanPolls(plan: any, userId: string) {
  if (!plan?.polls) return plan;
  return { ...plan, polls: plan.polls.map((p: any) => anonymizePoll(p, userId)) };
}

// Get all plans visible to the user: plans of their circles (minus surprises
// they're excluded from) + plans they were invited to as an external guest
router.get('/', async (req: AuthRequest, res) => {
  try {
    const now = new Date();
    const userId = req.userId!;
    const [plans, myCircles] = await Promise.all([prisma.plan.findMany({
      where: {
        archived: false,
        // Plans terminés depuis moins de 24 h compris (« Terminé », lecture seule)
        endDate: { gt: visibleSince(now) },
        ...visiblePlansWhere(userId),
      },
      include: {
        creator: { select: { id: true, pseudo: true } },
        members: { include: { user: { select: { id: true, pseudo: true } } }, orderBy: { joinedAt: 'asc' as const } },
        deleteVotes: { include: { user: { select: { id: true, pseudo: true } } } },
        // Couleur du Cercle : points et traits du calendrier
        circle: { select: { id: true, name: true, color: true } },
        extraCircles: { select: { circle: { select: { id: true, name: true } } } },
        _count: { select: { messages: true } },
        waitlist: { select: { userId: true, createdAt: true }, orderBy: { createdAt: 'asc' } },
        // Dernière activité (tri « Activité » de « Tous mes plans »)
        activities: { select: { at: true }, orderBy: { at: 'desc' }, take: 1 },
      },
      orderBy: [{ eventDate: { sort: 'asc', nulls: 'last' } }, { endDate: 'asc' }],
    }), prisma.circleMember.findMany({ where: { userId }, select: { circleId: true } })]);

    // Un invité externe ne doit rien savoir du Cercle : on masque son nom
    const circleIds = new Set(myCircles.map(c => c.circleId));
    const unseen = await unseenDetails(userId, plans.map(p => p.id));
    const counts = await unseenCounts(userId, unseen);
    const managed = await managedCircleIds(userId);
    res.json(plans.map(p => hideReservedList(forViewer(p, userId, managed), userId)).map(({ extraCircles, activities, ...p }) => {
      const u = unseen.get(p.id);
      // Plan pour plusieurs Cercles : affiché sous le Cercle de la personne, avec la liste des Cercles réunis
      const all = [p.circle, ...extraCircles.map(e => e.circle)];
      const mine = all.find(c => circleIds.has(c.id));
      const withUnseen = { ...p, circle: mine ?? p.circle, circles: extraCircles.length ? all : undefined, unseen: u?.sections ?? [], unseenAt: u?.at ?? null, seenAt: u?.seen ?? null, unseenCounts: counts.get(p.id), lastActivityAt: planLastActivity({ createdAt: p.createdAt, activities }).toISOString() };
      return mine ? withUnseen : { ...withUnseen, circle: null, circles: undefined, isGuest: true };
    }));
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get plan detail (full)
// GET /:id/last-names — noms de famille visibles dans un Plan (participants et membres de ses Cercles) : ceux qui ont choisi de
// les montrer, et tous pour les responsables et la direction d'une Organisation. Rien pour un invité extérieur ni si la liste est réservée.
router.get('/:id/last-names', async (req: AuthRequest, res) => {
  const access = await getPlanAccess(req.userId!, req.params.id);
  if (!access || access.isExcluded) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  if (!access.canView) { res.status(403).json({ error: 'Accès refusé' }); return; }
  if (access.isGuest) { res.json({}); return; }
  const plan = await prisma.plan.findUnique({ where: { id: req.params.id }, select: { id: true, circleId: true, creatorId: true, membersVisibility: true, circle: { select: { organisationId: true } } } });
  if (!plan || !(await canSeeMembers(plan, req.userId!))) { res.json({}); return; }
  const manager = !!plan.circle.organisationId && await isCircleManager(req.userId!, plan.circleId);
  const circleIds = await planCircleIds(plan);
  const visible = { lastName: { not: null }, ...(!manager && { showLastName: true }) };
  const users = await prisma.user.findMany({
    where: { ...visible, OR: [{ planMemberships: { some: { planId: plan.id } } }, { memberships: { some: { circleId: { in: circleIds } } } }] },
    select: { id: true, lastName: true },
  });
  res.json(Object.fromEntries(users.map(u => [u.id, u.lastName])));
});

router.get('/:id', async (req: AuthRequest, res) => {
  const access = await getPlanAccess(req.userId!, req.params.id);
  if (!access || access.isExcluded) {
    res.status(404).json({ error: 'Événement introuvable' });
    return;
  }
  if (!access.canView) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  const plan = await prisma.plan.findUnique({
    where: { id: req.params.id },
    include: planInclude,
  });
  if (!plan) {
    res.status(404).json({ error: 'Événement introuvable' });
    return;
  }
  const { extraCircles, circle, ...rest } = plan;
  const withGuests = await withGuestFlags(rest);
  const unseen = (await unseenDetails(req.userId!, [plan.id])).get(plan.id);
  const showMembers = await canSeeMembers(plan, req.userId!);
  const polled = anonymizePlanPolls(withGuests, req.userId!);
  const manages = plan.creatorId === req.userId || await isCircleManager(req.userId!, plan.circleId);
  const ended = plan.endDate < new Date();
  // Cercle d'une Organisation : écrire dans le chat et ajouter des fichiers dépendent du rôle (null = règles habituelles)
  const [orgChat, orgFiles] = await Promise.all([orgPlanAllows(req.userId!, plan.circleId, 'write_plan_chat'), orgPlanAllows(req.userId!, plan.circleId, 'add_files')]);
  res.json({
    ...hideReservedList(showMembers ? polled : maskMembers(polled, req.userId!), req.userId!),
    canWriteChat: orgChat !== false || plan.creatorId === req.userId,
    ...(orgFiles !== null && { filesMode: orgFiles || plan.creatorId === req.userId ? 'all' : 'managers' }),
    // Photos et fichiers : le créateur et les organisateurs en ajoutent même si la fonction est décochée (affiche)
    canManageFiles: manages,
    // Rubrique Membres : membres des Cercles qui n'ont pas encore répondu (lib/planPending.ts) — pas pour un invité externe,
    // ni quand la liste des participants est réservée ; relance par le créateur du Plan et l'organisation, une fois par jour
    pending: !access.isGuest && showMembers && !ended ? await pendingMembers(plan) : undefined,
    canNudge: manages && !ended,
    nextNudgeAt: manages ? nextNudgeAt(plan.lastNudgeAt) : null,
    // « Qui invite des personnes extérieures » (lib/planInvites.ts) : la fenêtre « Inviter » propose ou non le lien du Plan
    canInviteGuests: !access.isGuest && await canInviteGuests(req.userId!, plan),
    // Plan pour plusieurs Cercles : noms des Cercles réunis (jamais montrés à un invité externe)
    circles: extraCircles.length && !access.isGuest ? [circle, ...extraCircles.map(e => e.circle)] : undefined,
    // Onglets avec du nouveau depuis la dernière visite (pastilles)
    unseen: unseen?.sections ?? [],
    unseenAt: unseen?.at ?? null,
    // Dernière visite de chaque rubrique : ce qui est plus récent est mis en évidence dans le Plan
    seenAt: unseen?.seen ?? null,
    viewerIsGuest: access.isGuest,
    mediaToken: mintMediaToken(plan.id, req.userId!),
    // Récapitulatif PDF : créateur du Plan et gestionnaires du Cercle
    canRecap: await canDownloadRecap(req.userId!, plan),
    // Rubriques qui ont du contenu : l'app range les rubriques vides sous « + Ajouter » (2026-11-03)
    content: await planContent(plan.id),
    canDeletePolls: await canDeletePolls(req.userId!, plan),
    // « Y aller avec un Cercle » : possible depuis un événement en Mode annonce (pas pour un invité externe)
    canGoWithCircle: !access.isGuest && canProposeToCircles(plan),
    // Plan créé avec « Y aller avec un Cercle » : la carte de l'événement d'origine
    source: await sourceCardFor(plan),
    // Découvrir : comptes autorisés (panneau admin), créateur du Plan ou gestionnaires du Cercle
    ...(await canPublishPlan(req.userId!, plan) ? {
      canPublishDiscover: true,
      discover: await prisma.discoverEvent.findUnique({ where: { planId: plan.id }, select: { region: true, category: true } }),
      discoverBlocker: publishBlocker(plan),
    } : {}),
  });
});

// POST /:id/nudge — relancer les membres qui n'ont pas encore répondu (créateur du Plan et organisation, une fois par jour)
router.post('/:id/nudge', async (req: AuthRequest, res) => {
  const access = await getPlanAccess(req.userId!, req.params.id);
  if (!access || access.isExcluded || !access.canView) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  const plan = await prisma.plan.findUnique({ where: { id: req.params.id }, select: { id: true, title: true, circleId: true, creatorId: true, lastNudgeAt: true, endDate: true } });
  if (!plan) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  if (plan.creatorId !== req.userId && !await isCircleManager(req.userId!, plan.circleId)) { res.status(403).json({ error: 'Réservé au créateur de l’événement et aux organisateurs du Cercle' }); return; }
  if (nextNudgeAt(plan.lastNudgeAt)) { res.status(429).json({ error: 'Déjà relancé aujourd’hui : réessaie demain' }); return; }
  const pending = await pendingMembers(plan);
  if (!pending.length) { res.status(400).json({ error: 'Tout le monde a déjà répondu' }); return; }
  // Réservation : une seule relance même si deux personnes appuient en même temps
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const taken = await prisma.plan.updateMany({ where: { id: plan.id, OR: [{ lastNudgeAt: null }, { lastNudgeAt: { lt: since } }] }, data: { lastNudgeAt: new Date() } });
  if (!taken.count) { res.status(429).json({ error: 'Déjà relancé aujourd’hui : réessaie demain' }); return; }
  res.json({ ok: true, count: pending.length });
  const io = req.app.get('io');
  for (const u of pending) {
    // plan_activity (connu de toutes les apps installées) ; respecte le mode silencieux et les personnes masquées
    notifyUser(io, u.id, { type: 'plan_activity', planId: plan.id, planTitle: plan.title, circleId: plan.circleId, from: req.pseudo!, actorId: req.userId!, preview: `⏰ @${req.pseudo} attend ta réponse` });
  }
});

// PUT /:id/discover { region, category } — publier le Plan dans Découvrir (ou changer région / catégorie)
router.put('/:id/discover', async (req: AuthRequest, res) => {
  const plan = await prisma.plan.findUnique({ where: { id: req.params.id }, select: { id: true, creatorId: true, circleId: true } });
  if (!plan || !(await getPlanAccess(req.userId!, plan.id))?.canView) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  if (!(await canPublishPlan(req.userId!, plan))) { res.status(403).json({ error: 'Accès refusé' }); return; }
  const r = await publishPlan(plan.id, req.body?.region, req.body?.category, req.userId!);
  if ('error' in r) { res.status(400).json({ error: r.error }); return; }
  res.json(r);
});

// DELETE /:id/discover — retirer le Plan de Découvrir
router.delete('/:id/discover', async (req: AuthRequest, res) => {
  const plan = await prisma.plan.findUnique({ where: { id: req.params.id }, select: { id: true, creatorId: true, circleId: true } });
  if (!plan || !(await getPlanAccess(req.userId!, plan.id))?.canView) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  if (!(await canPublishPlan(req.userId!, plan))) { res.status(403).json({ error: 'Accès refusé' }); return; }
  await unpublishPlan(plan.id);
  res.json({ ok: true });
});

// GET /:id/recap — récapitulatif PDF du Plan (lib/planRecap.ts)
router.get('/:id/recap', async (req: AuthRequest, res) => {
  const access = await getPlanAccess(req.userId!, req.params.id);
  if (!access?.canView) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  if (!(await canDownloadRecap(req.userId!, access.plan))) {
    res.status(403).json({ error: 'Le récapitulatif est réservé au créateur de l’événement et aux organisateurs du Cercle' });
    return;
  }
  const pdf = await buildPlanRecapPdf(req.params.id, requestLocale(req));
  if (!pdf) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(pdf.filename)}`);
  res.send(pdf.buffer);
});

// Onglet consulté : efface sa pastille « nouveau » (pas de diffusion, voir lib/realtime.ts)
// « Tout effacer » de la cloche : tous les onglets de tous mes Plans en cours sont marqués vus
// (exclu de la diffusion temps réel, comme /:id/seen)
router.post('/seen-all', async (req: AuthRequest, res) => {
  const mine = await prisma.planMember.findMany({ where: { userId: req.userId!, plan: { archived: false, endDate: { gt: visibleSince() } } }, select: { planId: true } });
  for (const { planId } of mine) await markAllSeen(planId, req.userId!);
  res.json({ ok: true, count: mine.length });
});

router.post('/:id/seen', async (req: AuthRequest, res) => {
  const section = req.body?.section;
  if (!isPlanSection(section)) { res.status(400).json({ error: 'Onglet invalide' }); return; }
  const previous = await previousSeen(req.params.id, req.userId!, section);
  await markSectionSeen(req.params.id, req.userId!, section);
  res.json({ ok: true, previous });
});

// ─── Invités externes : lien d'invitation donnant accès à ce seul Plan ───────

function newGuestToken() {
  return crypto.randomBytes(18).toString('base64url');
}

const INVALID_INVITE = "Ce lien d'invitation n'est plus valide";

// POST /api/plans/:id/guest-link — obtenir le lien (tout membre du Plan)
router.post('/:id/guest-link', async (req: AuthRequest, res) => {
  try {
    const access = await getPlanAccess(req.userId!, req.params.id);
    if (!access || access.isExcluded) { res.status(404).json({ error: 'Événement introuvable' }); return; }
    if (!access.isPlanMember && !(await isCircleManager(req.userId!, access.plan.circleId))) { res.status(403).json({ error: 'Rejoins cet événement pour pouvoir inviter' }); return; }
    const rules = await prisma.plan.findUnique({ where: { id: access.plan.id }, select: { creatorId: true, circleId: true, guestInviteMode: true, visibility: true } });
    if (!rules || !(await canInviteGuests(req.userId!, rules))) { res.status(403).json({ error: GUESTS_RESERVED_ERROR }); return; }
    // Deux demandes en même temps (fenêtre « Inviter » ouverte juste après la création) : la seconde relit le lien créé
    const link = await prisma.planGuestLink.upsert({
      where: { planId: req.params.id },
      create: { planId: req.params.id, token: newGuestToken() },
      update: {},
    }).catch(async e => {
      if ((e as { code?: string }).code !== 'P2002') throw e;
      return prisma.planGuestLink.findUniqueOrThrow({ where: { planId: req.params.id } });
    });
    res.json({ token: link.token });
  } catch (e) {
    console.error('[guest link]', e);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /api/plans/:id/guest-link/reset — nouveau lien, l'ancien cesse de fonctionner (créateur uniquement)
// DELETE /:id/members/:userId — retirer quelqu'un du Plan (créateur du Plan ou organisateurs du Cercle). La personne
// ne le voit plus et ne peut plus y revenir (exclusion « removed », jamais affichée) ; un membre du Cercle aussi.
router.delete('/:id/members/:userId', async (req: AuthRequest, res) => {
  const planId = req.params.id, target = req.params.userId, io = req.app.get('io');
  const plan = await prisma.plan.findUnique({ where: { id: planId }, select: { id: true, title: true, creatorId: true, circleId: true } });
  if (!plan || !(await getPlanAccess(req.userId!, plan.id))?.canView) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  if (plan.creatorId !== req.userId && !(await isCircleManager(req.userId!, plan.circleId))) { res.status(403).json({ error: 'Réservé au créateur et aux organisateurs du Cercle' }); return; }
  if (target === req.userId) { res.status(400).json({ error: 'Pour partir toi-même, réponds « Absent(e) »' }); return; }
  if (target === plan.creatorId) { res.status(403).json({ error: 'Le créateur de l’événement ne peut pas être retiré' }); return; }
  const member = await prisma.planMember.findUnique({ where: { userId_planId: { userId: target, planId } }, include: { user: { select: { pseudo: true } } } });
  const waiting = await prisma.planWaitlist.findUnique({ where: { planId_userId: { planId, userId: target } } }).catch(() => null);
  if (!member && !waiting) { res.status(404).json({ error: 'Cette personne ne participe pas à l’événement' }); return; }
  if (member) {
    await removeUserFromRides(io, planId, target, member.user.pseudo).catch(e => console.error('[remove rides]', e));
    await removeFromPlanGames(planId, target);
  }
  await prisma.$transaction([
    prisma.planMember.deleteMany({ where: { planId, userId: target } }),
    prisma.planWaitlist.deleteMany({ where: { planId, userId: target } }),
    prisma.volunteerSignup.deleteMany({ where: { planId, userId: target } }),
    prisma.planDeleteVote.deleteMany({ where: { planId, userId: target } }),
    prisma.planExclusion.upsert({ where: { planId_userId: { planId, userId: target } }, create: { planId, userId: target, removed: true }, update: { removed: true } }),
  ]);
  notifyUser(io, target, { type: 'plan_gone', planTitle: plan.title, preview: 'Tu ne fais plus partie de cet événement' });
  io?.to(`user:${target}`).emit('plan-updated', { planId });
  res.json({ ok: true });
  promoteFromWaitlist(io, planId).catch(e => console.error('[waitlist remove]', e));
});

router.post('/:id/guest-link/reset', async (req: AuthRequest, res) => {
  try {
    const access = await getPlanAccess(req.userId!, req.params.id);
    if (!access || access.isExcluded) { res.status(404).json({ error: 'Événement introuvable' }); return; }
    if (access.plan.creatorId !== req.userId) { res.status(403).json({ error: 'Réservé au créateur' }); return; }
    const token = newGuestToken();
    await prisma.planGuestLink.upsert({
      where: { planId: req.params.id },
      create: { planId: req.params.id, token },
      update: { token, createdAt: new Date() },
    });
    res.json({ token });
  } catch (e) {
    console.error('[guest link reset]', e);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

async function findActiveInvite(token: string) {
  const link = await prisma.planGuestLink.findUnique({
    where: { token },
    include: {
      plan: {
        select: {
          id: true, title: true, eventDate: true, endDate: true, maxParticipants: true,
          creator: { select: { pseudo: true } },
          _count: { select: { members: { where: { rsvp: { not: 'out' } } } } },
        },
      },
    },
  });
  if (!link || link.plan.endDate <= new Date()) return null;
  return link.plan;
}

// GET /api/plans/guest-invite/:token — aperçu de l'invitation
router.get('/guest-invite/:token', async (req: AuthRequest, res) => {
  try {
    const plan = await findActiveInvite(req.params.token);
    const access = plan && await getPlanAccess(req.userId!, plan.id);
    if (!plan || !access || access.isExcluded) { res.status(404).json({ error: INVALID_INVITE }); return; }
    res.json({
      planId: plan.id,
      title: plan.title,
      eventDate: plan.eventDate,
      creatorPseudo: plan.creator.pseudo,
      alreadyMember: access.isPlanMember,
      full: !(await hasFreeSpot(plan)),
    });
  } catch (e) {
    console.error('[guest invite preview]', e);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /api/plans/guest-invite/:token/accept — rejoindre le Plan comme invité
router.post('/guest-invite/:token/accept', async (req: AuthRequest, res) => {
  try {
    const plan = await findActiveInvite(req.params.token);
    const access = plan && await getPlanAccess(req.userId!, plan.id);
    if (!plan || !access || access.isExcluded) { res.status(404).json({ error: INVALID_INVITE }); return; }
    if (access.isPlanMember) { res.json({ planId: plan.id }); return; }
    // Une place libre, et personne de la liste d'attente avant (elle passe en premier)
    if (!(await hasFreeSpot(plan))) {
      res.status(409).json({ error: 'Cet événement est complet' }); return;
    }
    await prisma.planMember.create({ data: { userId: req.userId!, planId: plan.id, rsvp: 'in' } });
    await markAllSeen(plan.id, req.userId!);
    res.json({ planId: plan.id });
    notifyMembershipChange(req.app.get('io'), plan.id, { id: req.userId!, pseudo: req.pseudo! }, 'join')
      .catch(e => console.error('[guest join notify]', e));
  } catch (e) {
    console.error('[guest invite accept]', e);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Update plan (creator only)
router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const plan = await prisma.plan.findUnique({ where: { id: req.params.id } });
    if (!plan) { res.status(404).json({ error: 'Événement introuvable' }); return; }

    // Créateur : tout. Paramètre « tous les participants » : les membres du Plan (hors invités
    // externes) modifient seulement les dates et le lieu ; le reste garde sa valeur actuelle.
    const isCreator = plan.creatorId === req.userId;
    if (!isCreator) {
      const member = plan.editMode === 'all' && await assertPlanMember(req.userId!, plan.id);
      const isGuest = member && (await guestIdsAmong(await planCircleIds(plan), [req.userId!])).has(req.userId!);
      if (!member || isGuest) { res.status(403).json({ error: 'Réservé au créateur' }); return; }
    }

    const { eventDate, endDate } = req.body;
    const title: string = isCreator ? req.body.title : plan.title;
    const description: string = isCreator ? req.body.description : plan.description;
    const maxParticipants = isCreator ? req.body.maxParticipants : plan.maxParticipants;
    const newLocation: string | null = req.body.location === undefined
      ? plan.location
      : (typeof req.body.location === 'string' && req.body.location.trim()) ? req.body.location.trim().slice(0, 200) : null;
    if (!title?.trim()) {
      res.status(400).json({ error: 'Titre requis' }); return;
    }
    const newDescription = typeof description === 'string' ? description.trim() : '';
    if (newDescription !== plan.description && parseRichInput(newDescription, DESCRIPTION_MAX) === undefined) {
      res.status(400).json({ error: `Description : ${DESCRIPTION_MAX} caractères maximum` }); return;
    }
    if (!endDate) {
      res.status(400).json({ error: 'Date de fin requise' }); return;
    }

    const newEventDate = eventDate ? new Date(eventDate) : null;
    const newEndDate = new Date(endDate);
    if (isNaN(newEndDate.getTime())) {
      res.status(400).json({ error: 'Date de fin invalide' }); return;
    }
    const planStart = newEventDate && !isNaN(newEventDate.getTime()) ? newEventDate : new Date();
    if (newEndDate.getTime() - planStart.getTime() > MAX_PLAN_DURATION_MS) {
      res.status(400).json({ error: 'Un événement ne peut pas durer plus de 3 semaines' }); return;
    }
    let newMaxParticipants: number | null = null;
    if (maxParticipants !== undefined && maxParticipants !== null && maxParticipants !== '') {
      newMaxParticipants = parseInt(String(maxParticipants), 10);
      if (isNaN(newMaxParticipants) || newMaxParticipants < 1) {
        res.status(400).json({ error: 'Limite de participants invalide' }); return;
      }
      // Places occupées : « Je suis in » et « Peut-être » (un « Je passe » ne compte pas)
      const currentCount = await occupiedCount(req.params.id);
      if (newMaxParticipants < currentCount) {
        res.status(400).json({ error: `${currentCount} personne(s) participent déjà, la limite doit être au moins ${currentCount}` }); return;
      }
    }

    // Cacher à… / Réservé à… (lib/planAccess.ts) : rien d'envoyé = inchangé. Une ancienne app n'envoie que
    // `excludedUserIds` : le mode du Plan est alors gardé.
    let exclusions: string[] | null = null;
    let visibility: 'hidden' | 'reserved' = plan.visibility === 'reserved' ? 'reserved' : 'hidden';
    // Organisation, rôles visés avec « Pour qui ? » : la liste suit les rôles (lib/orgSync.ts), « Modifier » n'y touche pas
    if (isCreator && !plan.orgRoleIds.length && (req.body.excludedUserIds !== undefined || req.body.allowedUserIds !== undefined || req.body.visibility !== undefined)) {
      const v = await exclusionsFor(await planCircleIds(plan), plan.creatorId, { visibility: req.body.visibility ?? plan.visibility, allowedUserIds: req.body.allowedUserIds, excludedUserIds: req.body.excludedUserIds });
      if ('error' in v) { res.status(400).json({ error: v.error }); return; }
      exclusions = v.ids;
      visibility = v.visibility;
    }
    const surprise = visibility === 'hidden' && (isCreator && typeof req.body.surprise === 'boolean' ? req.body.surprise : plan.surprise);

    // Paramètres avancés (créateur seul) : absents = inchangés
    const settings = isCreator ? req.body : {};
    const deletionMode = settings.deletionMode === undefined ? plan.deletionMode : parseDeletionMode(settings.deletionMode);
    const disabledFeatures = settings.disabledFeatures === undefined ? plan.disabledFeatures : parseDisabledFeatures(settings.disabledFeatures);
    const enabledFeatures = settings.enabledFeatures === undefined ? plan.enabledFeatures : parseEnabledFeatures(settings.enabledFeatures);
    const editMode = settings.editMode === undefined ? plan.editMode : parseEditMode(settings.editMode);
    const importantInfoMode = settings.importantInfoMode === undefined ? plan.importantInfoMode : parseImportantInfoMode(settings.importantInfoMode);
    const membersVisibility = settings.membersVisibility === undefined ? plan.membersVisibility : parseMembersVisibility(settings.membersVisibility);
    const filesMode = settings.filesMode === undefined ? plan.filesMode : parseFilesMode(settings.filesMode);
    const guestInviteMode = settings.guestInviteMode === undefined ? plan.guestInviteMode : parseGuestInviteMode(settings.guestInviteMode);
    const allowCirclePlans = parseAllowCirclePlans(settings.allowCirclePlans) ?? plan.allowCirclePlans;
    // Accompagnants par réponse (0 = désactivé, lib/party.ts)
    const companionsMax = settings.companionsMax === undefined ? plan.companionsMax : parseCompanionsMax(settings.companionsMax);
    if (companionsMax == null) { res.status(400).json({ error: 'Paramètres avancés invalides' }); return; }
    // Répétition (créateur seul) : absente = inchangée
    const repeat = settings.recurrence === undefined
      ? { recurrence: plan.recurrence, recurrenceUntil: plan.recurrenceUntil }
      : parseRecurrenceInput(settings.recurrence, settings.recurrenceUntil, eventDate ? new Date(eventDate) : null);
    if ('error' in repeat) { res.status(400).json({ error: repeat.error }); return; }
    if (!deletionMode || !disabledFeatures || !enabledFeatures || !editMode || !importantInfoMode || !membersVisibility || !filesMode || !guestInviteMode) { res.status(400).json({ error: 'Paramètres avancés invalides' }); return; }
    // L'Assemblée réunit les membres d'un seul Cercle : pas dans un Plan pour plusieurs Cercles
    if (enabledFeatures.includes('assemblee') && !plan.enabledFeatures.includes('assemblee') && (await planCircleIds(plan)).length > 1) {
      res.status(400).json({ error: 'L’Assemblée n’est pas disponible dans un événement pour plusieurs Cercles' }); return;
    }
    // Père Noël secret : la date du Plan est celle de l'échange, la fin vient après
    const santaError = santaDateError(enabledFeatures, newEventDate, newEndDate);
    if (santaError) { res.status(400).json({ error: santaError }); return; }

    const logs: { planId: string; field: string; oldValue: string | null; newValue: string | null; changedById: string }[] = [];
    const changedById = req.userId!;
    const planId = req.params.id;

    if (title.trim() !== plan.title)
      logs.push({ planId, field: 'title', oldValue: plan.title, newValue: title.trim(), changedById });
    if (newDescription !== plan.description)
      logs.push({ planId, field: 'description', oldValue: plan.description, newValue: newDescription, changedById });
    if (!sameMinute(plan.eventDate, newEventDate))
      logs.push({ planId, field: 'eventDate', oldValue: plan.eventDate?.toISOString() ?? null, newValue: newEventDate?.toISOString() ?? null, changedById });
    if (!sameMinute(plan.endDate, newEndDate))
      logs.push({ planId, field: 'endDate', oldValue: plan.endDate.toISOString(), newValue: newEndDate.toISOString(), changedById });
    if (newLocation !== plan.location)
      logs.push({ planId, field: 'location', oldValue: plan.location, newValue: newLocation, changedById });

    await prisma.plan.update({
      where: { id: planId },
      data: { title: title.trim(), description: newDescription, eventDate: newEventDate, endDate: newEndDate, maxParticipants: newMaxParticipants, location: newLocation, deletionMode, disabledFeatures, enabledFeatures, editMode, importantInfoMode, membersVisibility, allowCirclePlans, filesMode, guestInviteMode, companionsMax, recurrence: repeat.recurrence, recurrenceUntil: repeat.recurrenceUntil, visibility, surprise,
        // Fin repoussée : la notification « supprimé dans 4 heures » pourra repartir (lib/planLifecycle.ts)
        ...(!sameMinute(plan.endDate, newEndDate) && { deletionNoticeSentAt: null }) },
    });
    if (deletionMode === 'creator' && plan.deletionMode !== 'creator') {
      await prisma.planDeleteVote.deleteMany({ where: { planId } });
    }
    await enableCircleTools(plan.circleId, enabledFeatures);
    // Moins d'accompagnants permis : les réponses au-delà sont ramenées au nouveau maximum (des places se libèrent)
    if (companionsMax < plan.companionsMax) {
      const cut = await prisma.planMember.updateMany({ where: { planId, partySize: { gt: companionsMax + 1 } }, data: { partySize: companionsMax + 1 } });
      if (cut.count > 0) promoteFromWaitlist(req.app.get('io'), planId).catch(e => console.error('[party waitlist]', e));
    }

    if (logs.length > 0) {
      await prisma.planChangeLog.createMany({ data: logs });
    }

    if (exclusions) {
      // Une personne nouvellement exclue qui avait rejoint le Plan en est retirée
      const removed = await prisma.planMember.findMany({
        where: { planId, userId: { in: exclusions } },
        include: { user: { select: { pseudo: true } } },
      });
      for (const m of removed) {
        await removeUserFromRides(req.app.get('io'), planId, m.userId, m.user.pseudo)
          .catch(e => console.error('[exclusion rides cleanup]', e));
        await removeFromPlanGames(planId, m.userId);
      }
      await prisma.$transaction([
        // Les personnes retirées du Plan (removed) restent bloquées, quelle que soit la liste « Cacher à… »
        prisma.planExclusion.deleteMany({ where: { planId, removed: false } }),
        prisma.planExclusion.createMany({ data: exclusions.map(userId => ({ planId, userId })), skipDuplicates: true }),
        prisma.planMember.deleteMany({ where: { planId, userId: { in: exclusions } } }),
        prisma.volunteerSignup.deleteMany({ where: { planId, userId: { in: exclusions } } }),
        prisma.planDeleteVote.deleteMany({ where: { planId, userId: { in: exclusions } } }),
      ]);
    }

    // Règle d'invitation plus stricte : le lien déjà partagé est remplacé (un nouveau sera créé par qui en a le droit)
    if (GUEST_ORDER[guestInviteMode as keyof typeof GUEST_ORDER] > GUEST_ORDER[(plan.guestInviteMode ?? 'all') as keyof typeof GUEST_ORDER]) {
      await prisma.planGuestLink.deleteMany({ where: { planId } });
    }
    // Limite augmentée, exclusions… : des places ont pu se libérer pour la liste d'attente
    await promoteFromWaitlist(req.app.get('io'), planId);
    // Annonce publiée dans Découvrir : titre, dates et lieu suivent le Plan
    await refreshPlanDiscover(planId).catch(e => console.error('[discover plan]', e));
    const updated = await prisma.plan.findUnique({ where: { id: planId }, include: planInclude });
    const polled = anonymizePlanPolls(updated && await withGuestFlags(updated), req.userId!);
    res.json({
      ...hideReservedList(updated && !(await canSeeMembers(updated, req.userId!)) ? maskMembers(polled, req.userId!) : polled, req.userId!),
      mediaToken: mintMediaToken(planId, req.userId!),
    });
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /:id/waitlist — s'inscrire sur la liste d'attente d'un Plan complet (membres du Cercle)
router.post('/:id/waitlist', async (req: AuthRequest, res) => {
  const plan = await prisma.plan.findUnique({ where: { id: req.params.id }, select: { id: true, maxParticipants: true, endDate: true } });
  const access = await getPlanAccess(req.userId!, req.params.id);
  if (!plan || !access || access.isExcluded || !access.canView) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  if (!access.isCircleMember) { res.status(403).json({ error: 'La liste d’attente est réservée aux membres du Cercle' }); return; }
  const member = await prisma.planMember.findUnique({ where: { userId_planId: { userId: req.userId!, planId: plan.id } }, select: { rsvp: true } });
  if (member && member.rsvp !== 'out') { res.status(409).json({ error: 'Tu participes déjà à cet événement' }); return; }
  if (await hasFreeSpot(plan, req.userId!)) { res.status(409).json({ error: 'Il reste de la place : rejoins directement l’événement', full: false }); return; }
  await prisma.planWaitlist.upsert({
    where: { planId_userId: { planId: plan.id, userId: req.userId! } },
    create: { planId: plan.id, userId: req.userId! }, update: {},
  });
  const rows = await prisma.planWaitlist.findMany({ where: { planId: plan.id }, orderBy: { createdAt: 'asc' }, select: { userId: true } });
  res.json({ position: rows.findIndex(r => r.userId === req.userId) + 1 });
});

// DELETE /:id/waitlist — quitter la liste d'attente
router.delete('/:id/waitlist', async (req: AuthRequest, res) => {
  await prisma.planWaitlist.deleteMany({ where: { planId: req.params.id, userId: req.userId! } });
  res.json({ ok: true });
});

// Join a plan
router.post('/:id/join', async (req: AuthRequest, res) => {
  const plan = await prisma.plan.findUnique({ where: { id: req.params.id } });
  const access = await getPlanAccess(req.userId!, req.params.id);
  if (!plan || !access || access.isExcluded) {
    res.status(404).json({ error: 'Événement introuvable' });
    return;
  }
  // Les invités externes arrivent par le lien d'invitation, pas par ici
  if (!access.isCircleMember) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  const existing = await prisma.planMember.findUnique({
    where: { userId_planId: { userId: req.userId!, planId: req.params.id } },
  });
  if (existing) {
    res.status(409).json({ error: 'Tu es déjà dans cet événement' });
    return;
  }
  // Réponse donnée en rejoignant (2026-11-03, « Tu viens ? ») ; sans rien, « Je suis in » comme avant (anciennes apps).
  // « Je passe » n'occupe pas de place et ne prévient personne.
  const rsvp = req.body?.rsvp === 'maybe' || req.body?.rsvp === 'out' ? req.body.rsvp as 'maybe' | 'out' : 'in';
  if (rsvp !== 'out' && !(await hasFreeSpot(plan, req.userId!))) {
    res.status(409).json({ error: 'Cet événement est complet', full: true });
    return;
  }
  await prisma.planMember.create({ data: { userId: req.userId!, planId: req.params.id, rsvp } });
  await prisma.planWaitlist.deleteMany({ where: { planId: req.params.id, userId: req.userId! } });
  // Ce qui existait avant l'arrivée n'est pas « nouveau » pour le nouveau participant
  await markAllSeen(req.params.id, req.userId!);
  const updatedPlan = await prisma.plan.findUnique({
    where: { id: req.params.id },
    include: {
      creator: { select: { id: true, pseudo: true } },
      members: { include: { user: { select: { id: true, pseudo: true } } }, orderBy: { joinedAt: 'asc' as const } },
      deleteVotes: { include: { user: { select: { id: true, pseudo: true } } } },
      polls: { include: { options: { include: { votes: true } } } },
      items: true,
    },
  });
  const joined = anonymizePlanPolls(updatedPlan, req.userId!);
  res.json(hideReservedList(updatedPlan && !(await canSeeMembers(updatedPlan, req.userId!)) ? maskMembers(joined, req.userId!) : joined, req.userId!));

  if (rsvp === 'out') return;
  // Les participants sont prévenus de chaque arrivée (dans l'app + push)
  notifyMembershipChange(req.app.get('io'), req.params.id, { id: req.userId!, pseudo: req.pseudo! }, 'join')
    .catch(e => console.error('[join notify]', e));

  // Premier membre (hors créateur) qui rejoint le Plan : prévient le créateur
  // par email — une seule fois, pas à chaque nouvelle personne qui rejoint.
  if (updatedPlan && updatedPlan.members.length === 2 && updatedPlan.creatorId !== req.userId) {
    try {
      const creator = await prisma.user.findUnique({
        where: { id: updatedPlan.creatorId },
        select: { email: true, emailVerified: true, pseudo: true, notificationChannel: true, locale: true },
      });
      const joiner = updatedPlan.members.find(m => m.userId === req.userId)?.user;
      const creatorMuted = await isMuted(updatedPlan.creatorId, { planId: updatedPlan.id, circleId: updatedPlan.circleId });
      if (creator?.email && creator.emailVerified && wantsEmail(creator.notificationChannel, updatedPlan.creatorId) && joiner && !creatorMuted) {
        const m = mail(parseLocale(creator.locale) ?? 'fr');
        const result = await resend.emails.send({
          from: FROM_EMAIL,
          to: creator.email,
          subject: m.s('firstJoin.subject', { who: joiner.pseudo, plan: updatedPlan.title }),
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:auto">
              <h2>${m.t('firstJoin.title', { name: creator.pseudo })}</h2>
              <p>${m.t('firstJoin.text', { who: joiner.pseudo, plan: updatedPlan.title })}</p>
              <a href="${APP_URL}/dashboard?planId=${updatedPlan.id}" style="display:inline-block;padding:12px 24px;background:#ea5a2b;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
                ${m.t('common.viewPlan')}
              </a>
            ${notificationFooter('notification', m.locale)}
          </div>`,
        });
        if (result.error) console.error('[first_join email]', creator.email, result.error);
      }
    } catch (e) {
      console.error('[first_join notify]', e);
    }
  }
});

// Update RSVP
// PUT /:id/party { size, userId? } — nombre de personnes qui viennent avec une réponse, la personne comprise
// (accompagnants, lib/party.ts). Pour soi, ou pour quelqu'un d'autre par le créateur du Plan et les organisateurs du
// Cercle. Les places d'un Plan limité comptent ces personnes : on ne dépasse pas la limite.
router.put('/:id/party', async (req: AuthRequest, res) => {
  const targetId = typeof req.body?.userId === 'string' ? req.body.userId : req.userId!;
  const plan = await prisma.plan.findUnique({ where: { id: req.params.id }, select: { id: true, creatorId: true, circleId: true, maxParticipants: true, companionsMax: true } });
  if (!plan) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  if (targetId !== req.userId && plan.creatorId !== req.userId && !(await isCircleManager(req.userId!, plan.circleId))) {
    res.status(403).json({ error: 'Seul le créateur de l’événement peut le changer pour quelqu’un d’autre' }); return;
  }
  if (plan.companionsMax === 0) { res.status(400).json({ error: 'Les accompagnants ne sont pas prévus pour cet événement' }); return; }
  const size = parsePartySize(req.body?.size, plan.companionsMax);
  if (size === null) { res.status(400).json({ error: `De 1 à ${plan.companionsMax + 1} personnes` }); return; }
  const member = await prisma.planMember.findUnique({ where: { userId_planId: { userId: targetId, planId: plan.id } }, select: { rsvp: true, partySize: true } });
  if (!member || member.rsvp === 'out') { res.status(400).json({ error: 'Réponds d’abord « Je suis in » ou « Peut-être »' }); return; }
  if (size > member.partySize && plan.maxParticipants !== null) {
    const left = plan.maxParticipants - (await occupiedCount(plan.id, targetId));
    if (size > left) { res.status(409).json({ error: `Il ne reste que ${Math.max(0, left - 1)} place(s) pour des accompagnants`, full: true }); return; }
  }
  await prisma.planMember.update({ where: { userId_planId: { userId: targetId, planId: plan.id } }, data: { partySize: size } });
  if (size < member.partySize) promoteFromWaitlist(req.app.get('io'), plan.id).catch(e => console.error('[party waitlist]', e));
  res.json({ ok: true, partySize: size });
});

router.put('/:id/rsvp', async (req: AuthRequest, res) => {
  const { rsvp } = req.body;
  if (!['in', 'maybe', 'out'].includes(rsvp)) {
    res.status(400).json({ error: 'RSVP invalide' });
    return;
  }
  try {
    const before = await prisma.planMember.findUnique({
      where: { userId_planId: { userId: req.userId!, planId: req.params.id } },
      select: { rsvp: true, plan: { select: { id: true, maxParticipants: true } } },
    });
    // Revenir (de « Je passe » à « in » / « peut-être ») demande une place libre
    if (before?.rsvp === 'out' && rsvp !== 'out' && !(await hasFreeSpot(before.plan, req.userId!))) {
      res.status(409).json({ error: 'Cet événement est complet : inscris-toi sur la liste d’attente', full: true });
      return;
    }
    const member = await prisma.planMember.update({
      where: { userId_planId: { userId: req.userId!, planId: req.params.id } },
      // « Je passe » : on vient seul si l'on revient plus tard
      data: { rsvp, ...(before?.rsvp !== rsvp ? { rsvpAt: new Date() } : {}), ...(rsvp === 'out' ? { partySize: 1 } : {}) },
    });
    // Désistement (« Je passe ») ou retour : les autres participants sont prévenus
    const change = before && rsvpChange(before.rsvp, rsvp);
    if (change) {
      notifyMembershipChange(req.app.get('io'), req.params.id, { id: req.userId!, pseudo: req.pseudo! }, change)
        .catch(e => console.error('[rsvp notify]', e));
    }
    if (rsvp === 'out') {
      await removeUserFromRides(req.app.get('io'), req.params.id, req.userId!, req.pseudo!)
        .catch(e => console.error('[rsvp rides cleanup]', e));
      await removeUserFromShifts(req.params.id, req.userId!).catch(e => console.error('[rsvp shifts cleanup]', e));
      await removeFromPlanGames(req.params.id, req.userId!);
    }
    if (rsvp !== 'out') await prisma.planWaitlist.deleteMany({ where: { planId: req.params.id, userId: req.userId! } });
    res.json(member);
    // Une place libérée : la première personne en attente la prend
    if (rsvp === 'out' && before && before.rsvp !== 'out') promoteFromWaitlist(req.app.get('io'), req.params.id).catch(e => console.error('[waitlist rsvp]', e));
  } catch {
    res.status(404).json({ error: 'Tu n\'es pas membre de cet événement' });
  }
});

// Get messages

router.get('/:id/messages', async (req: AuthRequest, res) => {
  if (!(await assertPlanMember(req.userId!, req.params.id))) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  // ?all=1 (apps depuis le 2026-11-13) : tout le chat, réponses comprises, dans l'ordre d'arrivée (les 400 derniers) ;
  // sans : fil principal seulement, les réponses sous « N réponses » (anciennes apps)
  if (req.query.all === '1') {
    const all = await prisma.message.findMany({
      where: { planId: req.params.id },
      include: messageInclude,
      orderBy: { createdAt: 'desc' },
      take: 400,
    });
    res.json(all.reverse().map(withPlainContent));
    return;
  }
  const messages = await prisma.message.findMany({
    where: { planId: req.params.id, parentId: null },
    include: messageInclude,
    orderBy: { createdAt: 'asc' },
    take: 200,
  });
  res.json(messages.map(withPlainContent));
});

// Fil de réponses d'un message
router.get('/messages/:messageId/replies', async (req: AuthRequest, res) => {
  const parent = await prisma.message.findUnique({ where: { id: req.params.messageId } });
  if (!parent) { res.status(404).json({ error: 'Message introuvable' }); return; }
  if (!(await assertPlanMember(req.userId!, parent.planId))) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  const replies = await prisma.message.findMany({
    where: { parentId: req.params.messageId },
    include: messageInclude,
    orderBy: { createdAt: 'asc' },
  });
  res.json(replies.map(withPlainContent));
});

// Qui peut supprimer un sondage du Plan (même règle que « qui modifie les dates et le lieu »)
async function canDeletePolls(userId: string, plan: { id: string; creatorId: string; circleId: string; editMode: string }): Promise<boolean> {
  if (plan.creatorId === userId || (await isCircleManager(userId, plan.circleId))) return true;
  if (plan.editMode !== 'all') return false;
  const [member, inCircle] = await Promise.all([
    prisma.planMember.findUnique({ where: { userId_planId: { userId, planId: plan.id } }, select: { rsvp: true } }),
    prisma.circleMember.findUnique({ where: { userId_circleId: { userId, circleId: plan.circleId } }, select: { userId: true } }),
  ]);
  return !!member && !!inCircle;
}

// Create poll
router.post('/:id/polls', async (req: AuthRequest, res) => {
  if (!(await assertPlanMember(req.userId!, req.params.id))) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  if (await isFeatureDisabled(req.params.id, 'votes')) { res.status(403).json({ error: FEATURE_DISABLED_ERROR }); return; }
  const { question, options, anonymous } = req.body;
  if (!question?.trim() || !Array.isArray(options) || options.length < 2) {
    res.status(400).json({ error: 'Question et au moins 2 options requises' });
    return;
  }
  const poll = await prisma.poll.create({
    data: {
      question: question.trim(),
      anonymous: !!anonymous,
      planId: req.params.id,
      options: { create: (options as string[]).map((text) => ({ text: text.trim() })) },
    },
    include: { options: { include: { votes: true } } },
  });
  res.json(anonymizePoll(poll, req.userId!));
});

// Supprimer un sondage : le créateur du Plan et les gestionnaires du Cercle ; tous les participants (hors invités
// externes) si le Plan laisse tout le monde modifier les dates et le lieu (editMode « all »)
router.delete('/polls/:pollId', async (req: AuthRequest, res) => {
  const poll = await prisma.poll.findUnique({ where: { id: req.params.pollId }, select: { id: true, planId: true } });
  if (!poll) { res.status(404).json({ error: 'Sondage introuvable' }); return; }
  const plan = await prisma.plan.findUnique({ where: { id: poll.planId }, select: { id: true, creatorId: true, circleId: true, editMode: true } });
  if (!plan || !(await canDeletePolls(req.userId!, plan))) { res.status(403).json({ error: 'Tu ne peux pas supprimer ce sondage' }); return; }
  await prisma.poll.delete({ where: { id: poll.id } });
  res.json({ ok: true });
});

// Vote on a poll option
router.post('/polls/:optionId/vote', async (req: AuthRequest, res) => {
  const option = await prisma.pollOption.findUnique({
    where: { id: req.params.optionId },
    include: { poll: true },
  });
  if (!option) {
    res.status(404).json({ error: 'Option introuvable' });
    return;
  }
  if (!(await assertPlanMember(req.userId!, option.poll.planId))) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  if (await isFeatureDisabled(option.poll.planId, 'votes')) { res.status(403).json({ error: FEATURE_DISABLED_ERROR }); return; }
  // Remove user's existing votes on this poll
  const siblings = await prisma.pollOption.findMany({ where: { pollId: option.pollId } });
  await prisma.pollVote.deleteMany({
    where: { userId: req.userId!, pollOptionId: { in: siblings.map((s) => s.id) } },
  });
  await prisma.pollVote.create({ data: { userId: req.userId!, pollOptionId: req.params.optionId } });
  const updatedPoll = await prisma.poll.findUnique({
    where: { id: option.pollId },
    include: { options: { include: { votes: true } } },
  });
  res.json(anonymizePoll(updatedPoll, req.userId!));
});

// Add bring item
router.post('/:id/items', async (req: AuthRequest, res) => {
  if (!(await assertPlanMember(req.userId!, req.params.id))) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  const { label } = req.body;
  if (!label?.trim()) {
    res.status(400).json({ error: 'Label requis' });
    return;
  }
  // « Qui apporte quoi » fait partie des Dépenses : désactivé avec elles
  if (await isFeatureDisabled(req.params.id, 'depenses')) { res.status(403).json({ error: FEATURE_DISABLED_ERROR }); return; }
  const item = await prisma.bringItem.create({ data: { label: label.trim().slice(0, ITEM_LABEL_MAX), quantity: cleanQuantity(req.body.quantity), planId: req.params.id, createdById: req.userId! } });
  res.json(item);
});

// « Qui apporte quoi ? » : modifier ou retirer un élément — son auteur ou le créateur du Plan
// (les éléments sans auteur connu, plus anciens que le 2026-10-05 : le créateur seul)

async function editableItem(req: AuthRequest, res: any) {
  const item = await prisma.bringItem.findUnique({ where: { id: req.params.itemId }, include: { plan: { select: { creatorId: true } } } });
  if (!item) { res.status(404).json({ error: 'Élément introuvable' }); return null; }
  if (item.createdById !== req.userId && item.plan.creatorId !== req.userId) {
    res.status(403).json({ error: 'Seuls la personne qui l’a ajouté et le créateur de l’événement peuvent le modifier' }); return null;
  }
  if (await isFeatureDisabled(item.planId, 'depenses')) { res.status(403).json({ error: FEATURE_DISABLED_ERROR }); return null; }
  return item;
}

// PUT /api/plans/items/:itemId { label, quantity? }
router.put('/items/:itemId', async (req: AuthRequest, res) => {
  const item = await editableItem(req, res);
  if (!item) return;
  const label = typeof req.body?.label === 'string' ? req.body.label.trim() : '';
  if (!label) { res.status(400).json({ error: 'Label requis' }); return; }
  const updated = await prisma.bringItem.update({
    where: { id: item.id },
    data: { label: label.slice(0, ITEM_LABEL_MAX), quantity: cleanQuantity(req.body.quantity) },
  });
  res.json(updated);
});

// DELETE /api/plans/items/:itemId
router.delete('/items/:itemId', async (req: AuthRequest, res) => {
  const item = await editableItem(req, res);
  if (!item) return;
  await prisma.bringItem.delete({ where: { id: item.id } });
  res.json({ ok: true });
});

// Claim / unclaim a bring item
router.put('/items/:itemId/claim', async (req: AuthRequest, res) => {
  const item = await prisma.bringItem.findUnique({ where: { id: req.params.itemId } });
  if (!item) {
    res.status(404).json({ error: 'Item introuvable' });
    return;
  }
  if (!(await assertPlanMember(req.userId!, item.planId))) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  if (await isFeatureDisabled(item.planId, 'depenses')) { res.status(403).json({ error: FEATURE_DISABLED_ERROR }); return; }
  const updated = await prisma.bringItem.update({
    where: { id: req.params.itemId },
    data: { claimedBy: item.claimedBy === req.pseudo ? null : req.pseudo },
  });
  res.json(updated);
});

// PUT /api/plans/:id/important-info — informations importantes (après la description).
// Créateur du Plan, ou tous les participants si importantInfoMode = 'all'. Indépendant de la
// modification des dates et du lieu (editMode).
router.put('/:id/important-info', async (req: AuthRequest, res) => {
  const plan = await prisma.plan.findUnique({ where: { id: req.params.id }, select: { id: true, creatorId: true, importantInfo: true, importantInfoMode: true } });
  if (!plan) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  const allowed = plan.creatorId === req.userId
    || (plan.importantInfoMode === 'all' && await assertPlanMember(req.userId!, plan.id));
  if (!allowed) { res.status(403).json({ error: 'Seul le créateur de l’événement peut modifier ces informations' }); return; }
  const importantInfo = parseImportantInfo(req.body?.importantInfo);
  if (importantInfo === undefined) { res.status(400).json({ error: `Informations importantes : ${IMPORTANT_INFO_MAX} caractères maximum` }); return; }
  if (importantInfo !== plan.importantInfo) {
    await prisma.$transaction([
      prisma.plan.update({ where: { id: plan.id }, data: { importantInfo } }),
      prisma.planChangeLog.create({ data: { planId: plan.id, field: 'importantInfo', oldValue: plan.importantInfo, newValue: importantInfo, changedById: req.userId! } }),
    ]);
  }
  res.json({ ok: true, importantInfo });
});

// PUT /api/plans/:id/recurrence { recurrence, recurrenceUntil? } — créateur : changer ou arrêter
// la répétition (menu « Arrêter la répétition » : recurrence null)
router.put('/:id/recurrence', async (req: AuthRequest, res) => {
  const plan = await prisma.plan.findUnique({ where: { id: req.params.id }, select: { id: true, creatorId: true, eventDate: true } });
  if (!plan) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  if (plan.creatorId !== req.userId) { res.status(403).json({ error: 'Réservé au créateur de l’événement' }); return; }
  const repeat = parseRecurrenceInput(req.body?.recurrence, req.body?.recurrenceUntil, plan.eventDate);
  if ('error' in repeat) { res.status(400).json({ error: repeat.error }); return; }
  await prisma.plan.update({ where: { id: plan.id }, data: repeat });
  res.json(repeat);
});

// POST /api/plans/:id/skip — créateur, Plan récurrent : « Annuler cette fois ». Le Plan suivant
// est créé tout de suite, puis celui-ci est supprimé (photos comprises).
router.post('/:id/skip', async (req: AuthRequest, res) => {
  const plan = await prisma.plan.findUnique({ where: { id: req.params.id }, select: { id: true, creatorId: true, recurrence: true, nextOccurrenceId: true } });
  if (!plan) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  if (plan.creatorId !== req.userId) { res.status(403).json({ error: 'Réservé au créateur de l’événement' }); return; }
  if (!plan.recurrence || plan.nextOccurrenceId) { res.status(400).json({ error: 'Cet événement ne se répète pas' }); return; }
  const nextPlanId = await skipOccurrence(req.app, plan.id, createPlanInCircle);
  res.json({ nextPlanId });
});

// Toggle vote de suppression — supprime le plan si le seuil est atteint
router.post('/:id/vote-delete', async (req: AuthRequest, res) => {
  const planId = req.params.id;
  const userId = req.userId!;

  const plan = await prisma.plan.findUnique({
    where: { id: planId },
    include: { members: true, deleteVotes: true },
  });
  if (!plan) { res.status(404).json({ error: 'Événement introuvable' }); return; }

  const isMember = plan.members.some(m => m.userId === userId);
  if (!isMember) { res.status(403).json({ error: 'Accès refusé' }); return; }

  if (plan.deletionMode === 'creator') {
    // Paramètre avancé : le créateur supprime seul, sans vote
    if (plan.creatorId !== userId) { res.status(403).json({ error: 'Seul le créateur peut supprimer cet événement' }); return; }
    const notice = await prepareCancelNotice([planId], 'deleted', userId);
    await purgePlanFiles([planId]);
    await prisma.plan.delete({ where: { id: planId } });
    res.json({ deleted: true });
    notice(req.app.get('io'));
    return;
  }

  const existingVote = plan.deleteVotes.find(v => v.userId === userId);

  if (existingVote) {
    await prisma.planDeleteVote.delete({ where: { userId_planId: { userId, planId } } });
  } else {
    await prisma.planDeleteVote.create({ data: { userId, planId } });
  }

  const updated = await prisma.plan.findUnique({
    where: { id: planId },
    include: { members: true, deleteVotes: true },
  });

  const voteCount = updated!.deleteVotes.length;
  const threshold = Math.ceil(updated!.members.length / 2);

  if (voteCount >= threshold) {
    // Le créateur seul à voter (petit Plan) : annulé par lui ; sinon par le vote des participants
    const byCreator = userId === plan.creatorId && voteCount === 1;
    const notice = await prepareCancelNotice([planId], byCreator ? 'deleted' : 'voted', byCreator ? userId : null);
    await purgePlanFiles([planId]);
    await prisma.plan.delete({ where: { id: planId } });
    res.json({ deleted: true });
    notice(req.app.get('io'));
    return;
  }

  const full = await prisma.plan.findUnique({
    where: { id: planId },
    include: {
      creator: { select: { id: true, pseudo: true } },
      members: { include: { user: { select: { id: true, pseudo: true } } }, orderBy: { joinedAt: 'asc' as const } },
      deleteVotes: { include: { user: { select: { id: true, pseudo: true } } } },
      polls: { include: { options: { include: { votes: true } } } },
      items: true,
    },
  });
  const polledFull = anonymizePlanPolls(full, userId);
  res.json({ deleted: false, plan: hideReservedList(full && !(await canSeeMembers(full, userId)) ? maskMembers(polledFull, userId) : polledFull, userId) });
});

// ─── Dépenses ──────────────────────────────────────────────────────────────

router.get('/:id/expenses', async (req: AuthRequest, res) => {
  if (!(await assertPlanMember(req.userId!, req.params.id))) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  const [members, expenses, reimbursements] = await Promise.all([
    prisma.planMember.findMany({ where: { planId: req.params.id }, select: { userId: true, user: { select: { id: true, pseudo: true } } } }),
    prisma.expense.findMany({
      where: { planId: req.params.id },
      include: {
        paidBy: { select: { id: true, pseudo: true } },
        splitWith: { include: { user: { select: { id: true, pseudo: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.reimbursement.findMany({ where: { planId: req.params.id }, orderBy: { createdAt: 'desc' } }),
  ]);
  // Comptes tenus séparément par devise (CHF, EUR), sans conversion
  const byCurrency = computeByCurrency(members.map(m => m.userId), expenses, reimbursements);
  const pseudoOf = (id: string) => members.find(m => m.userId === id)?.user.pseudo;
  const balances = members.map(m => ({
    userId: m.userId,
    pseudo: m.user.pseudo,
    amounts: byCurrency.map(c => ({ currency: c.currency, balance: Math.round((c.balance.get(m.userId) ?? 0) * 100) / 100 })),
  }));
  const suggestedTransfers = byCurrency.flatMap(c => c.transfers.map(t => ({
    ...t, currency: c.currency, fromPseudo: pseudoOf(t.fromUserId), toPseudo: pseudoOf(t.toUserId),
  })));
  // Devise proposée par défaut dans le formulaire : celle de la dernière dépense du Plan
  const defaultCurrency = expenses[0]?.currency ?? 'CHF';
  res.json({ defaultCurrency, expenses, reimbursements, balances, suggestedTransfers });
});

router.post('/:id/expenses', async (req: AuthRequest, res) => {
  if (!(await assertPlanMember(req.userId!, req.params.id))) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  if (await isFeatureDisabled(req.params.id, 'depenses')) { res.status(403).json({ error: FEATURE_DISABLED_ERROR }); return; }
  const { description, amount, splitWith } = req.body;
  const parsedAmount = parseFloat(amount);
  if (!description?.trim() || isNaN(parsedAmount) || parsedAmount <= 0) {
    res.status(400).json({ error: 'Description et montant valides requis' });
    return;
  }
  const currency = req.body.currency === undefined ? 'CHF' : parseCurrency(req.body.currency);
  if (!currency) { res.status(400).json({ error: 'Devise invalide (CHF ou EUR)' }); return; }

  const planMembers = await prisma.planMember.findMany({ where: { planId: req.params.id }, select: { userId: true } });
  const memberIds = new Set(planMembers.map(m => m.userId));

  let participantIds: string[];
  if (Array.isArray(splitWith) && splitWith.length > 0) {
    participantIds = splitWith.filter((id: unknown) => typeof id === 'string' && memberIds.has(id));
    if (participantIds.length === 0) {
      res.status(400).json({ error: 'Sélectionne au moins un membre pour partager la dépense' });
      return;
    }
  } else {
    participantIds = [...memberIds];
  }

  const expense = await prisma.expense.create({
    data: {
      description: description.trim(),
      amount: parsedAmount,
      currency,
      planId: req.params.id,
      paidById: req.userId!,
      splitWith: { create: participantIds.map(userId => ({ userId })) },
    },
    include: {
      paidBy: { select: { id: true, pseudo: true } },
      splitWith: { include: { user: { select: { id: true, pseudo: true } } } },
    },
  });
  res.json(expense);
});

router.delete('/expenses/:expenseId', async (req: AuthRequest, res) => {
  const expense = await prisma.expense.findUnique({ where: { id: req.params.expenseId }, include: { plan: true } });
  if (!expense) { res.status(404).json({ error: 'Dépense introuvable' }); return; }
  if (expense.paidById !== req.userId && expense.plan.creatorId !== req.userId) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  await prisma.expense.delete({ where: { id: req.params.expenseId } });
  res.json({ ok: true });
});

router.post('/:id/reimbursements', async (req: AuthRequest, res) => {
  if (!(await assertPlanMember(req.userId!, req.params.id))) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  if (await isFeatureDisabled(req.params.id, 'depenses')) { res.status(403).json({ error: FEATURE_DISABLED_ERROR }); return; }
  const { toUserId, amount } = req.body;
  const parsedAmount = parseFloat(amount);
  if (!toUserId || isNaN(parsedAmount) || parsedAmount <= 0) {
    res.status(400).json({ error: 'Destinataire et montant valides requis' });
    return;
  }
  const currency = req.body.currency === undefined ? 'CHF' : parseCurrency(req.body.currency);
  if (!currency) { res.status(400).json({ error: 'Devise invalide (CHF ou EUR)' }); return; }
  if (!(await assertPlanMember(toUserId, req.params.id))) {
    res.status(400).json({ error: 'Le destinataire doit être membre de l’événement' });
    return;
  }
  const reimbursement = await prisma.reimbursement.create({
    data: { amount: parsedAmount, currency, planId: req.params.id, fromUserId: req.userId!, toUserId },
  });
  res.json(reimbursement);
});

// Export iCal (.ics) d'un Plan
router.get('/:id/ical', async (req: AuthRequest, res) => {
  const plan = await prisma.plan.findUnique({ where: { id: req.params.id } });
  if (!plan) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  if (!(await assertPlanMember(req.userId!, req.params.id))) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  const { start, end } = icsEventTimes(plan.eventDate, plan.endDate);

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EvLY//événement//FR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${plan.id}@estelle.fan`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsEscape(plan.title)}`,
    `DESCRIPTION:${icsEscape(stripFormatting(plan.description))}`,
    ...(plan.location ? [`LOCATION:${icsEscape(plan.location)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${plan.title.replace(/[^a-z0-9]/gi, '_')}.ics"`);
  res.send(ics);
});

export default router;

// Trajets, votes et dépenses : y a-t-il quelque chose ? (le reste de la fiche est toujours affiché)
async function planContent(planId: string) {
  const w = { where: { planId } };
  const [rides, requests, transit, polls, matches, wheels, expenses, reimbursements, items] = await Promise.all([
    prisma.ride.count(w), prisma.rideRequest.count(w), prisma.transitGroup.count(w),
    prisma.poll.count(w), prisma.matchPoll.count(w), prisma.wheel.count(w),
    prisma.expense.count(w), prisma.reimbursement.count(w), prisma.bringItem.count(w),
  ]);
  return { trajets: rides + requests + transit > 0, votes: polls + matches + wheels > 0, depenses: expenses + reimbursements + items > 0 };
}
