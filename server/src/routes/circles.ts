import { Router } from 'express';
import { COMPANIONS_DEFAULT, parseCompanionsMax } from '../lib/party';
import { parseThreshold } from '../lib/availability';
import { DESCRIPTION_MAX, parseRichInput } from '../lib/richText';
import { isAllowedReaction } from '../lib/reactions';
import { visibleSince } from '../lib/planLifecycle';
import { chatStateFor } from '../lib/circleChat';
import { escapeHtml } from '../lib/escapeHtml';
import rateLimit from 'express-rate-limit';
import prisma from '../lib/prisma';
import { santaDateError } from '../lib/secretSanta';
import { removeFromGamesInPlans } from '../lib/planGames';
import { promoteFromWaitlist } from '../lib/waitlist';
import { mutedAmong, withoutMuted } from '../lib/mutes';
import { purgeCircleFiles } from '../lib/storage';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { resend, FROM_EMAIL, APP_URL, notificationFooter } from '../lib/mailer';
import { countPlanKind, parsePlanKind } from '../lib/planKinds';
import { exclusionsFor, hideReservedList, hideReservedPlans, plansOfCircleWhere, validateExclusions } from '../lib/planAccess';
import { prepareCancelNotice } from '../lib/planCancel';
import { checkSourcePlan, parseAllowCirclePlans } from '../lib/planSource';
import { forViewer, managedCircleIds, parseMembersVisibility } from '../lib/memberPrivacy';
import { isCircleManager, nextCircleCreator, ORGANIZER_ROLE } from '../lib/circleRoles';
import { detachFromCircle } from '../lib/circleDetach';
import { afterCircleEntry, afterCircleExit, keptInAutoCircle, roleForAcceptance } from '../lib/orgSync';
import { orgAllows } from '../lib/orgPermissions';
import { broadcastWrites, resolveCircleWrite, joinCircleRoom, leaveCircleRoom } from '../lib/realtime';
import { getOrCreatePersonalCircle } from '../lib/express';
import { parseAdmissionMode, parseDeletionMode, parseDisabledFeatures, parseEnabledFeatures, parseEditMode, parseImportantInfo, parseImportantInfoMode, IMPORTANT_INFO_MAX, parsePlanCreationMode, parsePollCreationMode, PLAN_CREATION_RESERVED_ERROR, POLL_CREATION_RESERVED_ERROR, parseChatMode, parseFilesMode, parseGuestInviteMode, enableCircleTools } from '../lib/settings';
import { encryptMessage, withPlainContent } from '../lib/messageCrypto';
import { checkMessageEdit, cleanContent } from '../lib/messageEdit';
import { isPastOption, pollExpiresAt, withExpiry } from '../lib/pollExpiry';
import { countMessageSent } from '../lib/activity';
import { countFunnel } from '../lib/funnel';
import { compareByActivity, planLastActivity, sortCirclesByActivity } from '../lib/planOrder';
import { unseenByPlan, unseenDetails } from '../lib/planActivity';
import { notifyUser } from '../lib/push';
import { parseLocale, requestLocale, translateMessage } from '../lib/i18n';
import { mail } from '../lib/emailText';
import { wantsEmail } from '../lib/notificationPrefs';

import { parseRecurrenceInput } from '../lib/recurrence';
const router = Router();
router.use(requireAuth as any);
router.use(broadcastWrites(resolveCircleWrite));

export function generateCode(length = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

const circleInclude = {
  // Les autres membres voient le pseudo et le prénom, jamais le nom de famille
  members: { include: { user: { select: { id: true, pseudo: true, firstName: true } } }, orderBy: { joinedAt: 'asc' as const } },
  creator: { select: { id: true, pseudo: true } },
  organisation: { select: { id: true, name: true, fixedOrder: true } },
  deleteVotes: { include: { user: { select: { id: true, pseudo: true } } } },
  joinRequests: {
    include: {
      user: { select: { id: true, pseudo: true } },
      votes: { select: { userId: true } },
    },
    orderBy: { createdAt: 'asc' as const },
  },
};

// List circles of current user
router.get('/', async (req: AuthRequest, res) => {
  const now = new Date();
  const circles = await prisma.circle.findMany({
    where: { members: { some: { userId: req.userId } } },
    include: {
      ...circleInclude,
      _count: { select: { plans: { where: { exclusions: { none: { userId: req.userId } } } } } },
      plans: {
        where: { archived: false, endDate: { gt: now }, exclusions: { none: { userId: req.userId } } },
        // Prochain Plan : même ordre que la liste des Plans (lib/planOrder.ts)
        orderBy: [{ eventDate: { sort: 'asc', nulls: 'last' } }, { endDate: 'asc' }],
        take: 1,
        select: { id: true, title: true, eventDate: true, endDate: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
  const circleIds = circles.map(c => c.id);
  // Plans visibles de mes Cercles, y compris les Plans pour plusieurs Cercles (comptés dans chacun de leurs Cercles)
  const visiblePlans = (await prisma.plan.findMany({
    where: {
      archived: false, endDate: { gt: now }, exclusions: { none: { userId: req.userId } },
      OR: [{ circleId: { in: circleIds } }, { extraCircles: { some: { circleId: { in: circleIds } } } }],
    },
    orderBy: [{ eventDate: { sort: 'asc', nulls: 'last' } }, { endDate: 'asc' }],
    select: {
      id: true, title: true, eventDate: true, endDate: true, circleId: true, createdAt: true,
      extraCircles: { select: { circleId: true } },
      activities: { select: { at: true }, orderBy: { at: 'desc' }, take: 1 },
      members: { where: { userId: req.userId! }, select: { userId: true } },
    },
  })).map(p => ({ ...p, circleIds: [p.circleId, ...p.extraCircles.map(e => e.circleId)].filter(id => circleIds.includes(id)) }));
  // Pastille « nouveau » du Cercle : un de ses Plans (dont je suis participant) a un onglet non vu
  const myPlans = visiblePlans.filter(p => p.members.length > 0);
  const unseen = await unseenByPlan(req.userId!, myPlans.map(p => p.id));
  const circlesWithNews = new Set(myPlans.filter(p => (unseen.get(p.id)?.length ?? 0) > 0).flatMap(p => p.circleIds));
  // Dernière activité de chaque Cercle : son arrivée dans le Cercle, ses Plans visibles (création,
  // rubriques modifiées) et ses sondages de dates (création, messages)
  const [polls] = await Promise.all([
    prisma.circlePoll.findMany({
      where: { OR: [{ circleId: { in: circleIds } }, { extraCircles: { some: { circleId: { in: circleIds } } } }], resolvedAt: null, exclusions: { none: { userId: req.userId } } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, question: true, circleId: true, createdAt: true, extraCircles: { select: { circleId: true } },
        messages: { select: { createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
        options: { select: { eventDate: true, votes: { where: { userId: req.userId }, select: { userId: true } } } },
        declines: { where: { userId: req.userId }, select: { userId: true } },
      },
    }),
  ]);
  const last = new Map<string, number>();
  const bump = (id: string, d: Date) => last.set(id, Math.max(last.get(id) ?? 0, d.getTime()));
  for (const c of circles) bump(c.id, c.members.find(m => m.userId === req.userId)?.joinedAt ?? c.createdAt);
  for (const p of visiblePlans) for (const id of p.circleIds) bump(id, planLastActivity(p));
  for (const p of polls) for (const id of [p.circleId, ...p.extraCircles.map(e => e.circleId)]) bump(id, new Date(Math.max(p.createdAt.getTime(), p.messages[0]?.createdAt.getTime() ?? 0)));
  // Discussion du Cercle : dernier message (aperçu) et pastille « nouveau » ; un message fait aussi remonter le Cercle
  const chat = await chatStateFor(req.userId!, circles);
  for (const [id, st] of chat) if (st.last) bump(id, st.last.at);
  // Sondages de dates ouverts (non expirés) et ceux qui attendent ma réponse (ni vote ni « Pas disponible »)
  const openPolls = polls.filter(p => pollExpiresAt(p.createdAt, p.options.map(o => o.eventDate)) > now);
  const pollInfo = (circleId: string) => {
    const mine = openPolls.filter(p => p.circleId === circleId || p.extraCircles.some(e => e.circleId === circleId));
    const pending = mine.filter(p => p.declines.length === 0 && !p.options.some(o => o.votes.length > 0));
    return { pollCount: mine.length, pendingPolls: pending.map(p => ({ id: p.id, question: p.question })) };
  };
  // « Dispo » : nombre de personnes libres et premiers pseudos (carte du Cercle)
  const dispo = new Map<string, { count: number; pseudos: string[] }>();
  const dispoCircles = circles.filter(c => !c.isPersonal && c.availabilityEnabled);
  if (dispoCircles.length) {
    const [rows, blocks] = await Promise.all([
      prisma.availability.findMany({
        where: { circleId: { in: dispoCircles.map(c => c.id) }, expiresAt: { gt: now } },
        orderBy: { createdAt: 'asc' },
        select: { circleId: true, userId: true, user: { select: { pseudo: true } } },
      }),
      prisma.userBlock.findMany({ where: { blockerId: req.userId! }, select: { blockedId: true } }),
    ]);
    const hidden = new Set(blocks.map(b => b.blockedId));
    for (const c of dispoCircles) {
      const memberIds = new Set(c.members.map(m => m.userId));
      const mine = rows.filter(r => r.circleId === c.id && memberIds.has(r.userId) && !hidden.has(r.userId));
      if (mine.length) dispo.set(c.id, { count: mine.length, pseudos: mine.slice(0, 5).map(r => r.user.pseudo) });
    }
  }
  // Cercles d'une Organisation : qui crée dépend du rôle ; réglages présentés tels que la personne les vit (anciennes apps comprises)
  const orgModes = new Map<string, { planCreationMode: string; pollCreationMode: string }>();
  for (const c of circles.filter(x => x.organisationId)) {
    const [plan, poll] = await Promise.all([orgAllows(req.userId!, c.organisationId!, c.id, 'create_plan'), orgAllows(req.userId!, c.organisationId!, c.id, 'create_poll')]);
    orgModes.set(c.id, { planCreationMode: plan ? 'all' : 'creator', pollCreationMode: poll ? 'all' : 'creator' });
  }
  // Le Cercle le plus récemment actif en premier
  res.json(sortCirclesByActivity(circles.map(c => ({ ...c, lastActivityAt: new Date(last.get(c.id) ?? 0).toISOString() })))
    .map(c => {
      // Nombre de Plans et prochain Plan, Plans pour plusieurs Cercles compris
      const mine = visiblePlans.filter(p => p.circleIds.includes(c.id));
      const next = mine[0];
      return {
        ...c, ...orgModes.get(c.id), hasUnseen: circlesWithNews.has(c.id), ...pollInfo(c.id),
        chatUnseen: chat.get(c.id)?.unseen ?? false, chatLast: chat.get(c.id)?.last ?? null,
        dispo: dispo.get(c.id) ?? null,
        _count: { ...c._count, plans: mine.length },
        plans: next ? [{ id: next.id, title: next.title, eventDate: next.eventDate, endDate: next.endDate }] : [],
      };
    }));
});

const CIRCLE_COLORS = ['#6366f1', '#f43f5e', '#10b981', '#f59e0b', '#06b6d4', '#ec4899', '#8b5cf6', '#14b8a6'];
const MAX_CIRCLES_PER_USER = 20;
const CIRCLE_NAME_MAX = 60;
const MAX_PLAN_DURATION_MS = 21 * 24 * 60 * 60 * 1000; // 3 semaines

// Create a circle
router.post('/', async (req: AuthRequest, res) => {
  const { name, description, color } = req.body;
  if (!name?.trim()) {
    res.status(400).json({ error: 'Nom requis' });
    return;
  }
  if (name.trim().length > CIRCLE_NAME_MAX) {
    res.status(400).json({ error: `Le nom doit faire ${CIRCLE_NAME_MAX} caractères au plus` });
    return;
  }
  const createdCount = await prisma.circle.count({ where: { creatorId: req.userId!, organisationId: null } });
  if (createdCount >= MAX_CIRCLES_PER_USER) {
    res.status(400).json({ error: `Tu as atteint la limite de ${MAX_CIRCLES_PER_USER} Cercles créés.` });
    return;
  }
  let code = generateCode();
  while (await prisma.circle.findUnique({ where: { code } })) {
    code = generateCode();
  }
  const circle = await prisma.circle.create({
    data: {
      name: name.trim(),
      description: description?.trim() || null,
      color: CIRCLE_COLORS.includes(color) ? color : null,
      deletionMode: parseDeletionMode(req.body.deletionMode) ?? 'creator',
      planCreationMode: parsePlanCreationMode(req.body.planCreationMode) ?? 'all',
      pollCreationMode: parsePollCreationMode(req.body.pollCreationMode) ?? 'all',
      admissionMode: parseAdmissionMode(req.body.admissionMode) ?? 'creator',
      // Ancienne app (sans discussion) : rien n'est envoyé → désactivée
      chatMode: parseChatMode(req.body.chatMode) ?? 'off',
      // « Dispo » : désactivée par défaut à la création (aussi pour les anciennes apps qui n'envoient rien)
      availabilityEnabled: typeof req.body.availabilityEnabled === 'boolean' ? req.body.availabilityEnabled : false,
      // Fournisseurs et matériel : désactivés par défaut (anciennes apps comprises)
      suppliersEnabled: req.body.suppliersEnabled === true,
      equipmentEnabled: req.body.equipmentEnabled === true,
      code,
      creatorId: req.userId!,
      members: { create: { userId: req.userId!, role: 'admin' } },
    },
    include: circleInclude,
  });
  joinCircleRoom(req.app.get('io'), req.userId!, circle.id);
  res.json(circle);
});

// Changer la couleur du thème d'un Cercle (créateur uniquement)
router.put('/:id/color', async (req: AuthRequest, res) => {
  const { color } = req.body;
  if (color !== null && !CIRCLE_COLORS.includes(color)) {
    res.status(400).json({ error: 'Couleur invalide' });
    return;
  }
  const circle = await prisma.circle.findUnique({ where: { id: req.params.id } });
  if (!circle) { res.status(404).json({ error: 'Cercle introuvable' }); return; }
  if (!(await isCircleManager(req.userId!, circle.id))) { res.status(403).json({ error: 'Réservé au créateur et aux organisateurs' }); return; }
  const updated = await prisma.circle.update({
    where: { id: req.params.id },
    data: { color },
    include: circleInclude,
  });
  res.json(updated);
});

// Accepte une demande d'adhésion : ajoute le membre, supprime la demande, prévient l'intéressé.
async function acceptJoinRequest(app: any, request: { id: string; userId: string }, circleId: string, reason: string, orgRole?: { id: string; kind: string } | null) {
  await prisma.$transaction([
    prisma.circleJoinRequest.delete({ where: { id: request.id } }),
    prisma.circleMember.create({ data: { userId: request.userId, circleId, ...(orgRole && { orgRoleId: orgRole.id, role: orgRole.kind === 'responsible' ? ORGANIZER_ROLE : 'member' }) } }),
  ]);
  await hideReservedPlans(request.userId, circleId);
  joinCircleRoom(app.get('io'), request.userId, circleId);
  await afterCircleEntry(app, request.userId, circleId);

  const updatedCircle = await prisma.circle.findUnique({ where: { id: circleId }, include: circleInclude });

  try {
    const io = app.get('io');
    if (io && updatedCircle) {
      notifyUser(io, request.userId, {
        type: 'join_accepted',
        circleId,
        circleName: updatedCircle.name,
      });
    }
    const approvedUser = await prisma.user.findUnique({
      where: { id: request.userId },
      select: { email: true, emailVerified: true, pseudo: true, notificationChannel: true, locale: true },
    });
    if (updatedCircle && approvedUser?.email && approvedUser.emailVerified && wantsEmail(approvedUser.notificationChannel, request.userId)) {
      const m = mail(parseLocale(approvedUser.locale) ?? 'fr');
      await resend.emails.send({
        from: FROM_EMAIL,
        to: approvedUser.email,
        subject: m.s('joined.subject', { circle: updatedCircle.name }),
        html: `
          <div style="font-family:sans-serif;max-width:480px;margin:auto">
            <h2>${m.t('joined.title', { circle: updatedCircle.name, name: approvedUser.pseudo })}</h2>
            <p>${escapeHtml(translateMessage(reason, m.locale))}</p>
            <a href="${APP_URL}/dashboard" style="display:inline-block;padding:12px 24px;background:#ea5a2b;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
              ${m.t('common.openEvly')}
            </a>
          ${notificationFooter('simple', m.locale)}
          </div>`,
      }).then(r => { if (r.error) console.error('[join_accepted email]', approvedUser.email, r.error); });
    }
  } catch (e) {
    console.error('[join_accepted notify]', e);
  }
  return updatedCircle;
}

// Paramètres du Cercle (description comprise) — modifiables par le créateur et les organisateurs, visibles par tous
router.put('/:id/settings', async (req: AuthRequest, res) => {
  const circle = await prisma.circle.findUnique({ where: { id: req.params.id } });
  if (!circle) { res.status(404).json({ error: 'Cercle introuvable' }); return; }
  if (!(await isCircleManager(req.userId!, circle.id))) { res.status(403).json({ error: 'Réservé au créateur et aux organisateurs' }); return; }
  const deletionMode = req.body.deletionMode === undefined ? undefined : parseDeletionMode(req.body.deletionMode);
  const admissionMode = req.body.admissionMode === undefined ? undefined : parseAdmissionMode(req.body.admissionMode);
  if (deletionMode === undefined && req.body.deletionMode !== undefined) { res.status(400).json({ error: 'Mode de suppression invalide' }); return; }
  if (admissionMode === undefined && req.body.admissionMode !== undefined) { res.status(400).json({ error: "Mode d'admission invalide" }); return; }
  const planCreationMode = req.body.planCreationMode === undefined ? undefined : parsePlanCreationMode(req.body.planCreationMode);
  if (planCreationMode === undefined && req.body.planCreationMode !== undefined) { res.status(400).json({ error: 'Mode de création des événements invalide' }); return; }
  const pollCreationMode = req.body.pollCreationMode === undefined ? undefined : parsePollCreationMode(req.body.pollCreationMode);
  const chatMode = req.body.chatMode === undefined ? undefined : parseChatMode(req.body.chatMode);
  if (chatMode === undefined && req.body.chatMode !== undefined) { res.status(400).json({ error: 'Mode de discussion invalide' }); return; }
  const availabilityEnabled = typeof req.body.availabilityEnabled === 'boolean' ? req.body.availabilityEnabled : undefined;
  const availabilityThreshold = req.body.availabilityThreshold === undefined ? undefined : parseThreshold(req.body.availabilityThreshold);
  const suppliersEnabled = typeof req.body.suppliersEnabled === 'boolean' ? req.body.suppliersEnabled : undefined;
  const equipmentEnabled = typeof req.body.equipmentEnabled === 'boolean' ? req.body.equipmentEnabled : undefined;
  if (availabilityThreshold === undefined && req.body.availabilityThreshold !== undefined) { res.status(400).json({ error: 'Seuil invalide (entre 2 et 10 personnes)' }); return; }
  const description = typeof req.body.description === 'string' ? req.body.description.trim().slice(0, 500) : undefined;
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : undefined;
  if (name !== undefined && (name.length < 1 || name.length > CIRCLE_NAME_MAX)) {
    res.status(400).json({ error: `Le nom doit faire entre 1 et ${CIRCLE_NAME_MAX} caractères` }); return;
  }
  if (pollCreationMode === undefined && req.body.pollCreationMode !== undefined) { res.status(400).json({ error: 'Mode de création des sondages invalide' }); return; }
  // La suppression du Cercle reste l'affaire du créateur : les organisateurs ne changent pas sa règle
  if (deletionMode && deletionMode !== circle.deletionMode && circle.creatorId !== req.userId) {
    res.status(403).json({ error: 'Seul le créateur peut changer la règle de suppression du Cercle' });
    return;
  }

  await prisma.circle.update({
    where: { id: circle.id },
    data: { ...(name && { name }), ...(deletionMode && { deletionMode }), ...(admissionMode && { admissionMode }), ...(planCreationMode && { planCreationMode }), ...(pollCreationMode && { pollCreationMode }), ...(chatMode && { chatMode }), ...(description !== undefined && { description: description || null }),
      ...(availabilityEnabled !== undefined && { availabilityEnabled }), ...(availabilityThreshold !== undefined && { availabilityThreshold }),
      ...(suppliersEnabled !== undefined && { suppliersEnabled }), ...(equipmentEnabled !== undefined && { equipmentEnabled }) },
  });
  // « Dispo » coupée : les déclarations en cours disparaissent
  if (availabilityEnabled === false) await prisma.availability.deleteMany({ where: { circleId: circle.id } });

  // Historique des modifications (CircleChangeLog), visible des membres dans les paramètres
  const changes: { field: string; oldValue: string | null; newValue: string | null }[] = [];
  const track = (field: string, before: string | null, after: string | null | undefined) => {
    if (after !== undefined && (after || null) !== (before || null)) changes.push({ field, oldValue: before || null, newValue: after || null });
  };
  track('name', circle.name, name);
  track('description', circle.description, description);
  track('admissionMode', circle.admissionMode, admissionMode);
  track('planCreationMode', circle.planCreationMode, planCreationMode);
  track('pollCreationMode', circle.pollCreationMode, pollCreationMode);
  track('deletionMode', circle.deletionMode, deletionMode);
  track('chatMode', circle.chatMode, chatMode);
  track('availabilityEnabled', String(circle.availabilityEnabled), availabilityEnabled === undefined ? undefined : String(availabilityEnabled));
  track('availabilityThreshold', String(circle.availabilityThreshold), availabilityThreshold === undefined ? undefined : String(availabilityThreshold));
  track('suppliersEnabled', String(circle.suppliersEnabled), suppliersEnabled === undefined ? undefined : String(suppliersEnabled));
  track('equipmentEnabled', String(circle.equipmentEnabled), equipmentEnabled === undefined ? undefined : String(equipmentEnabled));
  if (changes.length) {
    await prisma.circleChangeLog.createMany({ data: changes.map(c => ({ ...c, circleId: circle.id, changedById: req.userId! })) });
  }
  // Nouveau nom : tous les membres sont prévenus (app + push)
  if (name && name !== circle.name) {
    const members = await prisma.circleMember.findMany({ where: { circleId: circle.id, userId: { not: req.userId! } }, select: { userId: true } });
    for (const m of members) {
      notifyUser(req.app.get('io'), m.userId, {
        type: 'circle_renamed', circleId: circle.id, circleName: name, preview: circle.name, from: req.pseudo, actorId: req.userId!,
      });
    }
  }
  // Les votes de suppression en cours n'ont plus de sens si c'est le créateur qui décide
  if (deletionMode === 'creator') await prisma.circleDeleteVote.deleteMany({ where: { circleId: circle.id } });
  // Passage en entrée libre : les demandes en attente sont acceptées
  if (admissionMode === 'open') {
    const pending = await prisma.circleJoinRequest.findMany({ where: { circleId: circle.id } });
    for (const r of pending) {
      await acceptJoinRequest(req.app, r, circle.id, 'Le Cercle est désormais ouvert à toute personne qui a le code.');
    }
  }
  const updated = await prisma.circle.findUnique({ where: { id: circle.id }, include: circleInclude });
  res.json(updated);
});

// Nommer / retirer un organisateur — réservé au créateur du Cercle
router.put('/:id/members/:userId/role', async (req: AuthRequest, res) => {
  const circle = await prisma.circle.findUnique({ where: { id: req.params.id } });
  if (!circle) { res.status(404).json({ error: 'Cercle introuvable' }); return; }
  if (circle.creatorId !== req.userId) { res.status(403).json({ error: 'Seul le créateur nomme les organisateurs' }); return; }
  const { role } = req.body;
  if (role !== ORGANIZER_ROLE && role !== 'member') { res.status(400).json({ error: 'Rôle invalide' }); return; }
  if (req.params.userId === circle.creatorId) { res.status(400).json({ error: 'Le créateur garde son rôle' }); return; }
  const member = await prisma.circleMember.findUnique({ where: { userId_circleId: { userId: req.params.userId, circleId: circle.id } } });
  if (!member) { res.status(404).json({ error: 'Membre introuvable' }); return; }
  await prisma.circleMember.update({ where: { userId_circleId: { userId: member.userId, circleId: circle.id } }, data: { role } });
  const updated = await prisma.circle.findUnique({ where: { id: circle.id }, include: circleInclude });
  res.json(updated);
});

// Demander à rejoindre un cercle — nécessite l'approbation d'au moins la
// moitié des membres actuels (même principe que la suppression d'un Cercle/Plan)
// Rejoindre avec le code seul (le nom peut changer, le code est unique) ; tentatives limitées
// pour empêcher d'essayer des codes en série
const joinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Trop de tentatives, réessaie dans quelques minutes.' },
});

// GET /api/circles/by-code/:code — aperçu d'un Cercle pour la page d'invitation (/rejoindre?code=…) :
// nom actuel et nombre de membres, rien d'autre. Même limite de tentatives que /join.
// GET /:id/last-names — noms de famille que la personne peut voir dans ce Cercle : ceux qui ont choisi de les montrer, et tous
// pour les responsables et la direction d'une Organisation. Jamais envoyés ailleurs (listes, Plans…).
router.get('/:id/last-names', async (req: AuthRequest, res) => {
  if (!(await assertCircleMember(req.userId!, req.params.id))) { res.status(403).json({ error: 'Accès refusé' }); return; }
  const circle = await prisma.circle.findUnique({ where: { id: req.params.id }, select: { organisationId: true } });
  const manager = !!circle?.organisationId && await isCircleManager(req.userId!, req.params.id);
  const members = await prisma.circleMember.findMany({
    where: { circleId: req.params.id, user: { lastName: { not: null }, ...(!manager && { showLastName: true }) } },
    select: { userId: true, user: { select: { lastName: true } } },
  });
  res.json(Object.fromEntries(members.map(m => [m.userId, m.user.lastName])));
});

router.get('/by-code/:code', joinLimiter, async (req: AuthRequest, res) => {
  const circle = await prisma.circle.findUnique({
    where: { code: req.params.code.trim().toUpperCase() },
    select: { name: true, color: true, organisationId: true, _count: { select: { members: true } } },
  });
  if (!circle) { res.status(404).json({ error: 'Ce lien d\'invitation n\'est plus valide (code inconnu).' }); return; }
  res.json({ name: circle.name, color: circle.color, memberCount: circle._count.members, organisation: !!circle.organisationId });
});

// POST /circles/personal — le Cercle personnel « Mes Plans » (lib/express.ts), créé au besoin : pour un Plan partagé
// seulement par lien (page /pere-noel, quand on ne veut pas le ranger dans un Cercle)
router.post('/personal', async (req: AuthRequest, res) => {
  const circle = await getOrCreatePersonalCircle(req.userId!, requestLocale(req));
  joinCircleRoom(req.app.get('io'), req.userId!, circle.id);
  res.json({ id: circle.id });
});

router.post('/join', joinLimiter, async (req: AuthRequest, res) => {
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  if (!code) {
    res.status(400).json({ error: 'Code requis' });
    return;
  }
  const circle = await prisma.circle.findUnique({ where: { code } });
  if (!circle) {
    res.status(404).json({ error: 'Aucun Cercle ne correspond à ce code. Vérifie-le.' });
    return;
  }
  const existing = await prisma.circleMember.findUnique({
    where: { userId_circleId: { userId: req.userId!, circleId: circle.id } },
  });
  if (existing) {
    res.status(409).json({ error: 'Tu es déjà dans ce Cercle', code: 'already_member' });
    return;
  }
  if (circle.admissionMode === 'open') {
    // Entrée libre : le nom + le code suffisent
    await prisma.circleJoinRequest.deleteMany({ where: { circleId: circle.id, userId: req.userId! } });
    await prisma.circleMember.create({ data: { userId: req.userId!, circleId: circle.id } });
    await hideReservedPlans(req.userId!, circle.id);
    joinCircleRoom(req.app.get('io'), req.userId!, circle.id);
    await afterCircleEntry(req.app, req.userId!, circle.id);
    const joined = await prisma.circle.findUnique({ where: { id: circle.id }, include: circleInclude });
    res.json({ pending: false, circle: joined, circleName: circle.name });
    return;
  }
  const existingRequest = await prisma.circleJoinRequest.findUnique({
    where: { circleId_userId: { circleId: circle.id, userId: req.userId! } },
  });
  if (existingRequest) {
    res.json({ pending: true, circleName: circle.name, admissionMode: circle.admissionMode, organisation: !!circle.organisationId });
    return;
  }

  await prisma.circleJoinRequest.create({ data: { circleId: circle.id, userId: req.userId! } });
  res.json({ pending: true, circleName: circle.name, admissionMode: circle.admissionMode, organisation: !!circle.organisationId });
  await notifyJoinRequest(req.app, circle, req.userId!);
});

// Nouvelle demande d'adhésion : prévient les membres (ou seulement le créateur et les
// organisateurs s'ils valident seuls) — temps réel + push + email
async function notifyJoinRequest(app: any, circle: { id: string; name: string; creatorId: string; admissionMode: string }, requesterId: string, skipUserId?: string) {
  const requester = await prisma.user.findUnique({ where: { id: requesterId }, select: { pseudo: true } });
  const byCreator = circle.admissionMode === 'creator';
  try {
    const io = app.get('io');
    const members = (await prisma.circleMember.findMany({
      where: { circleId: circle.id, ...(byCreator && { OR: [{ userId: circle.creatorId }, { role: ORGANIZER_ROLE }] }) },
      select: { userId: true, user: { select: { email: true, emailVerified: true, pseudo: true, notificationChannel: true, locale: true } } },
    })).filter(m => m.userId !== skipUserId);
    // Organisation : la direction a ses équipes en silence. Si personne d'autre ne peut être prévenu, la demande
    // ne doit pas rester sans réponse : les administrateurs de l'Organisation la reçoivent quand même.
    const { organisationId } = await prisma.circle.findUniqueOrThrow({ where: { id: circle.id }, select: { organisationId: true } });
    let forced = new Set<string>();
    if (organisationId && members.length) {
      const muted = await mutedAmong({ circleId: circle.id }, members.map(m => m.userId));
      if (members.every(m => muted.has(m.userId))) {
        const admins = await prisma.organisationMember.findMany({ where: { organisationId, isAdmin: true, userId: { in: members.map(m => m.userId) } }, select: { userId: true } });
        forced = new Set((admins.length ? admins : members).map(m => m.userId));
      }
    }
    if (io) {
      for (const m of members) {
        notifyUser(io, m.userId, {
          type: 'join_request',
          circleId: circle.id,
          circleName: circle.name,
          from: requester?.pseudo,
          actorId: requesterId,
        }, { ignoreMute: forced.has(m.userId) });
      }
    }
    // Cercle en silence (lib/mutes.ts) : pas d'email
    const eligible = members.filter(m => m.user.email && m.user.emailVerified && wantsEmail(m.user.notificationChannel, m.userId));
    const recipients = [...await withoutMuted({ circleId: circle.id }, eligible, m => m.userId), ...eligible.filter(m => forced.has(m.userId))];
    await Promise.all(recipients.map(r => {
      const m = mail(parseLocale(r.user.locale) ?? 'fr');
      return resend.emails.send({
      from: FROM_EMAIL,
      to: r.user.email!,
      subject: m.s('joinRequest.subject', { who: requester?.pseudo ?? '', circle: circle.name }),
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto">
          <h2>${m.t('common.hello', { name: r.user.pseudo })}</h2>
          <p>${m.t('joinRequest.text', { who: requester?.pseudo ?? '', circle: circle.name })}</p>
          <p>${m.t(byCreator ? 'joinRequest.byManagers' : 'joinRequest.byVote')}</p>
          <a href="${APP_URL}/dashboard" style="display:inline-block;padding:12px 24px;background:#ea5a2b;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
            ${m.t('joinRequest.button')}
          </a>
        ${notificationFooter('notification', m.locale)}
          </div>`,
    }).then(x => { if (x.error) console.error('[join_request email]', r.user.email, x.error); })
      .catch(e => console.error('[join_request email]', r.user.email, e));
    }));
  } catch (e) {
    console.error('[join_request notify]', e);
  }
}

// GET /api/circles/:id/history — historique des modifications du Cercle (membres)
router.get('/:id/history', async (req: AuthRequest, res) => {
  if (!(await assertCircleMember(req.userId!, req.params.id))) { res.status(403).json({ error: 'Accès refusé' }); return; }
  const logs = await prisma.circleChangeLog.findMany({
    where: { circleId: req.params.id },
    orderBy: { changedAt: 'desc' },
    take: 50,
    include: { changedBy: { select: { pseudo: true } } },
  });
  res.json(logs);
});

// ─── Inviter un compte EvLY existant (CircleInvitation) ───────────────────────

const inviteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Trop d\'invitations, réessaie dans quelques minutes.' },
});

// POST /api/circles/:id/invitations { identifier } — pseudo ou email exact d'un compte existant
router.post('/:id/invitations', inviteLimiter, async (req: AuthRequest, res) => {
  const circleId = req.params.id;
  if (!(await assertCircleMember(req.userId!, circleId))) { res.status(403).json({ error: 'Accès refusé' }); return; }
  const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().replace(/^@/, '') : '';
  if (!identifier || identifier.length > 120) { res.status(400).json({ error: 'Indique un pseudo ou un email' }); return; }
  const invitee = await prisma.user.findFirst({
    where: {
      isLight: false,
      ...(identifier.includes('@')
        ? { email: { equals: identifier.toLowerCase(), mode: 'insensitive' as const } }
        : { pseudo: { equals: identifier, mode: 'insensitive' as const } }),
    },
    select: { id: true, pseudo: true, email: true, emailVerified: true, notificationChannel: true, locale: true },
  });
  if (!invitee) { res.status(404).json({ error: 'Aucun compte EvLY ne correspond à ce pseudo ou à cet email.' }); return; }
  if (invitee.id === req.userId) { res.status(400).json({ error: 'Tu fais déjà partie du Cercle 😉' }); return; }
  const already = await prisma.circleMember.findUnique({ where: { userId_circleId: { userId: invitee.id, circleId } } });
  if (already) { res.status(409).json({ error: `@${invitee.pseudo} fait déjà partie du Cercle` }); return; }

  const circle = await prisma.circle.findUnique({ where: { id: circleId }, select: { name: true } });
  await prisma.circleInvitation.upsert({
    where: { circleId_inviteeId: { circleId, inviteeId: invitee.id } },
    create: { circleId, inviterId: req.userId!, inviteeId: invitee.id },
    update: { inviterId: req.userId!, createdAt: new Date() },
  });
  res.json({ ok: true, pseudo: invitee.pseudo });

  // La personne invitée est prévenue (app + push, et email selon ses réglages)
  notifyUser(req.app.get('io'), invitee.id, {
    type: 'circle_invite', circleName: circle?.name, from: req.pseudo, actorId: req.userId!,
  });
  if (invitee.email && invitee.emailVerified && wantsEmail(invitee.notificationChannel, invitee.id)) {
    const m = mail(parseLocale(invitee.locale) ?? 'fr');
    resend.emails.send({
      from: FROM_EMAIL,
      to: invitee.email,
      subject: m.s('circleInvite.subject', { who: req.pseudo ?? '', circle: circle?.name ?? '' }),
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto">
          <h2>${m.t('common.hello', { name: invitee.pseudo })}</h2>
          <p>${m.t('circleInvite.text', { who: req.pseudo ?? '', circle: circle?.name ?? '' })}</p>
          <a href="${APP_URL}/dashboard?invitations=1" style="display:inline-block;padding:12px 24px;background:#ea5a2b;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
            ${m.t('circleInvite.button')}
          </a>
        ${notificationFooter('simple', m.locale)}
        </div>`,
    }).then(r => { if (r.error) console.error('[circle_invite email]', r.error); })
      .catch(e => console.error('[circle_invite email]', e));
  }
});

// GET /api/circles/invitations/mine — invitations reçues en attente
router.get('/invitations/mine', async (req: AuthRequest, res) => {
  const invites = await prisma.circleInvitation.findMany({
    where: { inviteeId: req.userId! },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, createdAt: true,
      circle: { select: { id: true, name: true, color: true, description: true, _count: { select: { members: true } } } },
      inviter: { select: { pseudo: true, firstName: true } },
    },
  });
  res.json(invites);
});

// POST /api/circles/invitations/:inviteId/accept — mêmes règles qu'avec le code
router.post('/invitations/:inviteId/accept', async (req: AuthRequest, res) => {
  const invite = await prisma.circleInvitation.findUnique({
    where: { id: req.params.inviteId },
    include: { circle: { select: { id: true, name: true, creatorId: true, admissionMode: true } } },
  });
  if (!invite || invite.inviteeId !== req.userId) { res.status(404).json({ error: 'Invitation introuvable' }); return; }
  const { circle } = invite;
  const io = req.app.get('io');
  await prisma.circleInvitation.delete({ where: { id: invite.id } });

  const already = await prisma.circleMember.findUnique({ where: { userId_circleId: { userId: req.userId!, circleId: circle.id } } });
  const inviterIsMember = !!(await prisma.circleMember.findUnique({ where: { userId_circleId: { userId: invite.inviterId, circleId: circle.id } } }));
  const direct = circle.admissionMode === 'open'
    || (circle.admissionMode === 'creator' && inviterIsMember && await isCircleManager(invite.inviterId, circle.id));

  if (!already && direct) {
    await prisma.circleJoinRequest.deleteMany({ where: { circleId: circle.id, userId: req.userId! } });
    await prisma.circleMember.create({ data: { userId: req.userId!, circleId: circle.id } });
    await hideReservedPlans(req.userId!, circle.id);
    joinCircleRoom(io, req.userId!, circle.id);
    await afterCircleEntry(req.app, req.userId!, circle.id);
  }
  if (already || direct) {
    io?.to(`circle:${circle.id}`).emit('circle-updated', { circleId: circle.id });
    const joined = await prisma.circle.findUnique({ where: { id: circle.id }, include: circleInclude });
    res.json({ pending: false, circle: joined, circleName: circle.name });
    return;
  }

  // Sinon : demande d'adhésion, comme avec le code (voix de la personne qui invite comptée en mode vote)
  let request = await prisma.circleJoinRequest.findUnique({ where: { circleId_userId: { circleId: circle.id, userId: req.userId! } } });
  const isNew = !request;
  if (!request) request = await prisma.circleJoinRequest.create({ data: { circleId: circle.id, userId: req.userId! } });
  if (circle.admissionMode === 'vote' && inviterIsMember) {
    await prisma.circleJoinVote.upsert({
      where: { requestId_userId: { requestId: request.id, userId: invite.inviterId } },
      create: { requestId: request.id, userId: invite.inviterId },
      update: {},
    });
    const [memberCount, voteCount] = await Promise.all([
      prisma.circleMember.count({ where: { circleId: circle.id } }),
      prisma.circleJoinVote.count({ where: { requestId: request.id } }),
    ]);
    if (voteCount >= Math.ceil(memberCount / 2)) {
      const joined = await acceptJoinRequest(req.app, request, circle.id, 'Tu as été invité(e) et les membres du Cercle ont validé ton arrivée.');
      io?.to(`circle:${circle.id}`).emit('circle-updated', { circleId: circle.id });
      res.json({ pending: false, circle: joined, circleName: circle.name });
      return;
    }
  }
  io?.to(`circle:${circle.id}`).emit('circle-updated', { circleId: circle.id });
  res.json({ pending: true, circleName: circle.name, admissionMode: circle.admissionMode });
  if (isNew) await notifyJoinRequest(req.app, circle, req.userId!, invite.inviterId);
});

// DELETE /api/circles/invitations/:inviteId — refuser (la personne qui invite n'est pas prévenue)
router.delete('/invitations/:inviteId', async (req: AuthRequest, res) => {
  await prisma.circleInvitation.deleteMany({ where: { id: req.params.inviteId, inviteeId: req.userId! } });
  res.json({ ok: true });
});

// Voter pour accepter une demande — accepte le membre si le seuil est atteint
router.post('/:id/join-requests/:requestId/vote', async (req: AuthRequest, res) => {
  const circleId = req.params.id;
  const userId = req.userId!;

  const member = await prisma.circleMember.findUnique({
    where: { userId_circleId: { userId, circleId } },
  });
  if (!member) { res.status(403).json({ error: 'Accès refusé' }); return; }

  const request = await prisma.circleJoinRequest.findUnique({ where: { id: req.params.requestId } });
  if (!request || request.circleId !== circleId) {
    res.status(404).json({ error: 'Demande introuvable' });
    return;
  }

  const circleSettings = await prisma.circle.findUnique({ where: { id: circleId }, select: { creatorId: true, admissionMode: true } });
  if (circleSettings?.admissionMode !== 'vote') {
    // Validation par le créateur ou un organisateur (ou entrée libre : demande restée d'avant le changement)
    if (!(await isCircleManager(userId, circleId))) {
      res.status(403).json({ error: 'Seuls le créateur et les organisateurs du Cercle valident les demandes' });
      return;
    }
    // Organisation : le rôle peut être choisi en acceptant
    const orgRole = await roleForAcceptance(userId, circleId, req.body?.orgRoleId);
    if (orgRole === 'refused') { res.status(403).json({ error: 'Réservé à la direction de l’Organisation' }); return; }
    const updatedCircle = await acceptJoinRequest(req.app, request, circleId, 'Ta demande a été validée par les organisateurs du Cercle.', orgRole);
    res.json({ accepted: true, circle: updatedCircle });
    return;
  }

  const existingVote = await prisma.circleJoinVote.findUnique({
    where: { requestId_userId: { requestId: request.id, userId } },
  });
  if (existingVote) {
    await prisma.circleJoinVote.delete({ where: { requestId_userId: { requestId: request.id, userId } } });
  } else {
    await prisma.circleJoinVote.create({ data: { requestId: request.id, userId } });
  }

  const [memberCount, voteCount] = await Promise.all([
    prisma.circleMember.count({ where: { circleId } }),
    prisma.circleJoinVote.count({ where: { requestId: request.id } }),
  ]);
  const threshold = Math.ceil(memberCount / 2);

  if (voteCount >= threshold) {
    const updatedCircle = await acceptJoinRequest(req.app, request, circleId, 'Les membres du Cercle ont validé ta demande.');
    res.json({ accepted: true, circle: updatedCircle });
    return;
  }

  const updatedCircle = await prisma.circle.findUnique({ where: { id: circleId }, include: circleInclude });
  res.json({ accepted: false, circle: updatedCircle, votes: voteCount, threshold });
});

// Get circle details
// Refuser une demande — uniquement quand le Cercle est en validation par le créateur.
// En mode vote, aucun refus unilatéral : seule la majorité fait foi.
router.delete('/:id/join-requests/:requestId', async (req: AuthRequest, res) => {
  const circle = await prisma.circle.findUnique({ where: { id: req.params.id } });
  if (!circle) { res.status(404).json({ error: 'Cercle introuvable' }); return; }
  if (circle.admissionMode === 'vote' || !(await isCircleManager(req.userId!, circle.id))) {
    res.status(403).json({ error: 'Seuls le créateur et les organisateurs peuvent refuser une demande, hors mode vote' });
    return;
  }
  const request = await prisma.circleJoinRequest.findUnique({ where: { id: req.params.requestId } });
  if (!request || request.circleId !== circle.id) { res.status(404).json({ error: 'Demande introuvable' }); return; }
  await prisma.circleJoinRequest.delete({ where: { id: request.id } });
  const updated = await prisma.circle.findUnique({ where: { id: circle.id }, include: circleInclude });
  res.json(updated);
  // La personne est prévenue par email (elle n'est pas membre : pas de notification dans l'app), sans dire qui a refusé
  try {
    const refused = await prisma.user.findUnique({ where: { id: request.userId }, select: { email: true, emailVerified: true, pseudo: true, firstName: true, locale: true } });
    if (refused?.email && refused.emailVerified) {
      const m = mail(parseLocale(refused.locale) ?? 'fr');
      const r = await resend.emails.send({
        from: FROM_EMAIL,
        to: refused.email,
        subject: m.s('joinRefused.subject', { circle: circle.name }),
        html: `
          <div style="font-family:sans-serif;max-width:480px;margin:auto">
            <p>${m.t('joinRefused.hello', { name: refused.firstName || refused.pseudo })}</p>
            <p>${m.t('joinRefused.text', { circle: circle.name })}</p>
            <p>${m.t('joinRefused.hint')}</p>
          </div>`,
      });
      if (r.error) console.error('[join_refused email]', refused.email, r.error);
    }
  } catch (e) {
    console.error('[join_refused email]', e);
  }
});

router.get('/:id', async (req: AuthRequest, res) => {
  const member = await prisma.circleMember.findUnique({
    where: { userId_circleId: { userId: req.userId!, circleId: req.params.id } },
  });
  if (!member) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  const circle = await prisma.circle.findUnique({ where: { id: req.params.id }, include: circleInclude });
  res.json(circle);
});

// List plans for a circle
router.get('/:id/plans', async (req: AuthRequest, res) => {
  const member = await prisma.circleMember.findUnique({
    where: { userId_circleId: { userId: req.userId!, circleId: req.params.id } },
  });
  if (!member) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  const plans = await prisma.plan.findMany({
    where: { ...plansOfCircleWhere(req.params.id), archived: false, endDate: { gt: visibleSince() }, exclusions: { none: { userId: req.userId! } } },
    include: {
      creator: { select: { id: true, pseudo: true } },
      // Plan pour plusieurs Cercles : les Cercles réunis (étiquette sur la carte)
      circle: { select: { id: true, name: true, color: true } },
      extraCircles: { select: { circle: { select: { id: true, name: true, color: true } } } },
      members: { include: { user: { select: { id: true, pseudo: true } } }, orderBy: { joinedAt: 'asc' as const } },
      deleteVotes: { include: { user: { select: { id: true, pseudo: true } } } },
      _count: { select: { messages: true } },
      activities: { select: { at: true }, orderBy: { at: 'desc' }, take: 1 },
      waitlist: { select: { userId: true, createdAt: true }, orderBy: { createdAt: 'asc' } },
    },
    orderBy: [{ eventDate: { sort: 'asc', nulls: 'last' } }, { endDate: 'asc' }],
  });
  const unseen = await unseenDetails(req.userId!, plans.map(p => p.id));
  const managed = await managedCircleIds(req.userId!);
  // Le Plan le plus récemment modifié en premier (création, chat, infos, réponses…)
  res.json(plans.map(p => hideReservedList(forViewer(p, req.userId!, managed), req.userId!))
    .map(({ activities, extraCircles, circle, ...p }) => ({ ...p, circles: extraCircles.length ? [circle, ...extraCircles.map(e => e.circle)] : undefined, lastActivityAt: planLastActivity({ createdAt: p.createdAt, activities }).toISOString(), unseen: unseen.get(p.id)?.sections ?? [], seenAt: unseen.get(p.id)?.seen ?? null }))
    .sort(compareByActivity));
});

// Paramètres avancés : création des Plans, et des sondages de dates, réservée au créateur et aux organisateurs
async function canCreatePlans(userId: string, circleId: string): Promise<boolean> {
  const circle = await prisma.circle.findUnique({ where: { id: circleId }, select: { planCreationMode: true, organisationId: true } });
  if (circle?.organisationId) return orgAllows(userId, circle.organisationId, circleId, 'create_plan');
  return !!circle && (circle.planCreationMode !== 'creator' || await isCircleManager(userId, circleId));
}

async function canCreatePolls(userId: string, circleId: string): Promise<boolean> {
  const circle = await prisma.circle.findUnique({ where: { id: circleId }, select: { pollCreationMode: true, organisationId: true } });
  if (circle?.organisationId) return orgAllows(userId, circle.organisationId, circleId, 'create_poll');
  return !!circle && (circle.pollCreationMode !== 'creator' || await isCircleManager(userId, circleId));
}

// Début, fin et lieu d'un Plan créé depuis la fenêtre « Créer un Plan »
export function missingPlanBasics(body: any): string | null {
  if (!body?.eventDate || !body?.endDate) return 'Indique la date de début et la date de fin';
  // Lieu « À définir » (2026-11-03) : case cochée à la création, le Plan est enregistré sans lieu et l'affiche ainsi
  if (body.locationTbd === true) return null;
  if (typeof body.location !== 'string' || !body.location.trim()) return 'Indique le lieu';
  return null;
}

// Create a plan in a circle
interface NewPlanInput {
  title: string;
  description: string;
  eventDate?: string | null;
  endDate: string;
  location?: string | null;
  maxParticipants?: string | number | null;
  excludedUserIds?: unknown;
  /** « hidden » (cacher à excludedUserIds) ou « reserved » (seulement allowedUserIds), lib/planAccess.ts */
  visibility?: unknown;
  allowedUserIds?: unknown;
  /** Caché pour une surprise : bandeau « Chut » (vrai par défaut pour les anciennes apps, qui ne l'envoient pas) */
  surprise?: unknown;
  deletionMode?: unknown;
  disabledFeatures?: unknown;
  enabledFeatures?: unknown;
  editMode?: unknown;
  importantInfo?: unknown;
  importantInfoMode?: unknown;
  recurrence?: unknown;
  recurrenceUntil?: unknown;
  /** Plan pour plusieurs Cercles : autres Cercles (créateur ou organisateur de chacun), à la création seulement */
  extraCircleIds?: unknown;
  /** Qui voit les participants (lib/memberPrivacy.ts) */
  membersVisibility?: unknown;
  /** Qui ajoute des photos et fichiers : « all » ou « managers » (Mode annonce) */
  filesMode?: unknown;
  /** Qui invite des personnes extérieures : « all », « managers » ou « none » (lib/planInvites.ts) */
  guestInviteMode?: unknown;
  /** Accompagnants par réponse (0 = désactivé, défaut 5, lib/party.ts) */
  companionsMax?: unknown;
  /** Type choisi à la création (« Plan spécifique », lib/planKinds.ts) */
  kind?: unknown;
  /** Mode annonce : les membres peuvent y aller avec un de leurs Cercles (lib/planSource.ts) */
  allowCirclePlans?: unknown;
  /** « Y aller avec un Cercle » : l'événement en Mode annonce d'où vient ce Plan */
  sourcePlanId?: unknown;
}

const MAX_EXTRA_CIRCLES = 20;

// Plan pour plusieurs Cercles : Cercles en plus du Cercle du Plan, dont la personne est créatrice ou
// organisatrice (jamais un Cercle personnel « Mes Plans »)
async function parseExtraCircles(circleId: string, creatorId: string, raw: unknown): Promise<{ ids: string[] } | { error: string }> {
  if (raw === undefined || raw === null) return { ids: [] };
  if (!Array.isArray(raw) || raw.some(x => typeof x !== 'string')) return { error: 'Liste des Cercles invalide' };
  const ids = [...new Set(raw as string[])].filter(id => id !== circleId);
  if (ids.length > MAX_EXTRA_CIRCLES) return { error: 'Trop de Cercles pour un seul événement' };
  for (const id of ids) {
    const circle = await prisma.circle.findUnique({ where: { id }, select: { isPersonal: true } });
    if (!circle || circle.isPersonal || !(await isCircleManager(creatorId, id))) {
      return { error: 'Tu dois être créateur ou organisateur de chaque Cercle choisi' };
    }
  }
  return { ids };
}

// Crée un Plan dans un Cercle et notifie les membres (temps réel + email).
// Partagé entre POST /:id/plans et la conversion d'un CirclePoll en Plan.
// `org` : destinataires déjà vérifiés par « Pour qui ? » (lib/orgSync.ts), jamais lu dans la requête
export async function createPlanInCircle(app: any, circleId: string, creatorId: string, input: NewPlanInput, org?: { extraIds: string[]; roleIds: string[]; excludedIds: string[] }) {
  const { title, description, eventDate, endDate, location, maxParticipants } = input;
  if (!title?.trim()) return { error: 'Titre requis' as const };
  if (!endDate) return { error: 'Date de fin obligatoire' as const };
  const parsedEndDate = new Date(endDate);
  if (isNaN(parsedEndDate.getTime()) || parsedEndDate <= new Date()) {
    return { error: 'La date de fin doit être dans le futur' as const };
  }
  const parsedEventDate = eventDate ? new Date(eventDate) : null;
  const planStart = parsedEventDate && !isNaN(parsedEventDate.getTime()) ? parsedEventDate : new Date();
  if (parsedEndDate.getTime() - planStart.getTime() > MAX_PLAN_DURATION_MS) {
    return { error: 'Un événement ne peut pas durer plus de 3 semaines' as const };
  }
  let parsedMaxParticipants: number | null = null;
  if (maxParticipants !== undefined && maxParticipants !== null && maxParticipants !== '') {
    parsedMaxParticipants = parseInt(String(maxParticipants), 10);
    if (isNaN(parsedMaxParticipants) || parsedMaxParticipants < 1) {
      return { error: 'Limite de participants invalide' as const };
    }
  }
  const importantInfo = parseImportantInfo(input.importantInfo);
  if (importantInfo === undefined) return { error: `Informations importantes : ${IMPORTANT_INFO_MAX} caractères maximum` };
  const repeat = parseRecurrenceInput(input.recurrence, input.recurrenceUntil, parsedEventDate);
  if ('error' in repeat) return { error: repeat.error };
  const santaError = santaDateError(parseEnabledFeatures(input.enabledFeatures) ?? [], parsedEventDate, parsedEndDate);
  if (santaError) return { error: santaError };
  const extra = org ? { ids: org.extraIds } : await parseExtraCircles(circleId, creatorId, input.extraCircleIds);
  if ('error' in extra) return { error: extra.error };
  if (extra.ids.length) {
    if (!org && !(await isCircleManager(creatorId, circleId))) return { error: 'Tu dois être créateur ou organisateur de chaque Cercle choisi' };
    // L'Assemblée réunit les membres d'un seul Cercle (ses votants)
    if ((parseEnabledFeatures(input.enabledFeatures) ?? []).includes('assemblee')) return { error: 'L’Assemblée n’est pas disponible dans un événement pour plusieurs Cercles' };
  }
  const excl = org ? { ids: org.excludedIds, visibility: (org.roleIds.length ? 'reserved' : 'hidden') as 'reserved' | 'hidden' } : await exclusionsFor([circleId, ...extra.ids], creatorId, input);
  if ('error' in excl) return { error: excl.error };
  const exclusions = excl.ids;
  const source = await checkSourcePlan(creatorId, input.sourcePlanId, circleId);
  if (source && 'error' in source) return { error: source.error };
  const cleanDescription = parseRichInput(description, DESCRIPTION_MAX);
  if (cleanDescription === undefined) return { error: `Description : ${DESCRIPTION_MAX} caractères maximum` };

  // Qui invite des personnes extérieures : par défaut, ouvert à tous dans un Cercle en entrée libre, réservé à l'organisation
  // sinon (anciennes apps comprises)
  const guestInviteMode = parseGuestInviteMode(input.guestInviteMode)
    ?? ((await prisma.circle.findUnique({ where: { id: circleId }, select: { admissionMode: true } }))?.admissionMode === 'open' ? 'all' : 'managers');
  const plan = await prisma.plan.create({
    data: {
      title: title.trim(),
      description: cleanDescription,
      eventDate: parsedEventDate,
      endDate: parsedEndDate,
      location: location?.trim() || null,
      maxParticipants: parsedMaxParticipants,
      deletionMode: parseDeletionMode(input.deletionMode) ?? 'creator',
      disabledFeatures: parseDisabledFeatures(input.disabledFeatures) ?? [],
      enabledFeatures: parseEnabledFeatures(input.enabledFeatures) ?? [],
      editMode: parseEditMode(input.editMode) ?? 'creator',
      importantInfo,
      importantInfoMode: parseImportantInfoMode(input.importantInfoMode) ?? 'creator',
      membersVisibility: parseMembersVisibility(input.membersVisibility) ?? 'all',
      filesMode: parseFilesMode(input.filesMode) ?? 'all',
      // Par défaut : ouvert à tous dans un Cercle en entrée libre, réservé à l'organisation sinon (anciennes apps comprises)
      guestInviteMode,
      companionsMax: parseCompanionsMax(input.companionsMax) ?? COMPANIONS_DEFAULT,
      kind: parsePlanKind(input.kind),
      allowCirclePlans: parseAllowCirclePlans(input.allowCirclePlans) ?? true,
      visibility: excl.visibility,
      surprise: excl.visibility === 'hidden' && (typeof input.surprise === 'boolean' ? input.surprise : true),
      sourcePlanId: source?.sourcePlanId ?? null,
      sourceTitle: source?.sourceTitle ?? null,
      recurrence: repeat.recurrence,
      recurrenceUntil: repeat.recurrenceUntil,
      creatorId,
      circleId,
      orgRoleIds: org?.roleIds ?? [],
      members: { create: { userId: creatorId, rsvp: 'in' } },
      exclusions: { create: exclusions.map(userId => ({ userId })) },
      extraCircles: { create: extra.ids.map(id => ({ circleId: id })) },
    },
    include: {
      creator: { select: { id: true, pseudo: true } },
      members: { include: { user: { select: { id: true, pseudo: true } } }, orderBy: { joinedAt: 'asc' as const } },
      exclusions: { where: { removed: false }, include: { user: { select: { id: true, pseudo: true } } } },
      _count: { select: { messages: true } },
    },
  });
  countPlanKind(parsePlanKind(input.kind));

  // Les sockets des membres des autres Cercles rechargent aussi leur liste
  const io = app.get('io');
  for (const id of extra.ids) io?.to(`circle:${id}`).emit('circle-updated', { circleId: id });
  notifyNewPlan(app, [circleId, ...extra.ids], plan).catch(e => console.error('[new_plan notify]', e));
  // Parcours d'inscription : premier Plan d'un vrai compte (pas d'un organisateur sans compte)
  prisma.plan.count({ where: { creatorId, creator: { isLight: false } } })
    .then(n => { if (n === 1) countFunnel('funnel_first_plan'); })
    .catch(() => {});

  await enableCircleTools(circleId, plan.enabledFeatures).catch(e => console.error('[circle tools]', e));
  return { plan };
}

// Notifier les membres du cercle (sauf le créateur) — temps réel + email
// Plan pour plusieurs Cercles : chaque Cercle à son tour, une seule notification par personne
async function notifyNewPlan(app: any, circleIds: string[], plan: any) {
  const done = new Set<string>([plan.creatorId]);
  for (const circleId of circleIds) await notifyNewPlanInCircle(app, circleId, plan, done);
}

async function notifyNewPlanInCircle(app: any, circleId: string, plan: any, done: Set<string>) {
  const io = app.get('io');
  const circle = await prisma.circle.findUnique({
    where: { id: circleId },
    select: {
      name: true,
      members: { select: { userId: true, user: { select: { email: true, emailVerified: true, pseudo: true, notificationChannel: true, locale: true } } } },
    },
  });
  if (!circle) return;
  const excluded = new Set((plan.exclusions ?? []).map((e: { userId: string }) => e.userId));
  const otherMembers = circle.members.filter(m => !done.has(m.userId) && !excluded.has(m.userId));
  for (const m of otherMembers) done.add(m.userId);

  if (io) {
    for (const m of otherMembers) {
      notifyUser(io, m.userId, {
        type: 'new_plan',
        planId: plan.id,
        planTitle: plan.title,
        circleId,
        circleName: circle.name,
        from: plan.creator.pseudo,
        actorId: plan.creatorId,
      });
    }
  }

  const recipients = await withoutMuted({ circleId }, otherMembers.filter((m: any) => m.user.email && m.user.emailVerified && wantsEmail(m.user.notificationChannel, m.userId)), (m: any) => m.userId);
  await Promise.all(recipients.map((r: any) => {
    const m = mail(parseLocale(r.user.locale) ?? 'fr');
    return resend.emails.send({
    from: FROM_EMAIL,
    to: r.user.email!,
    subject: m.s('newPlan.subject', { circle: circle.name, plan: plan.title }),
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto">
        <h2>${m.t('common.hello', { name: r.user.pseudo })}</h2>
        <p>${m.t('newPlan.text', { who: plan.creator.pseudo, circle: circle.name })}</p>
        <p style="font-size:16px;font-weight:600;margin:16px 0">${escapeHtml(plan.title)}</p>
        <a href="${APP_URL}/dashboard?planId=${plan.id}" style="display:inline-block;padding:12px 24px;background:#ea5a2b;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
          ${m.t('common.viewPlan')}
        </a>
      ${notificationFooter('notification', m.locale)}
          </div>`,
  }).then(x => { if (x.error) console.error('[new_plan email]', r.user.email, x.error); })
    .catch(e => console.error('[new_plan email]', r.user.email, e));
  }));
}

router.post('/:id/plans', async (req: AuthRequest, res) => {
  const member = await prisma.circleMember.findUnique({
    where: { userId_circleId: { userId: req.userId!, circleId: req.params.id } },
  });
  if (!member) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  if (!(await canCreatePlans(req.userId!, req.params.id))) { res.status(403).json({ error: PLAN_CREATION_RESERVED_ERROR }); return; }
  // Fenêtre « Créer un Plan » : début, fin et lieu obligatoires (le Plan express et les répétitions ont leurs propres règles)
  const missing = missingPlanBasics(req.body);
  if (missing) { res.status(400).json({ error: missing }); return; }
  const result = await createPlanInCircle(req.app, req.params.id, req.userId!, req.body);
  if ('error' in result) { res.status(400).json({ error: result.error }); return; }
  // Plan lancé depuis « Dispo » : les dispos du Cercle ont trouvé leur Plan, elles s'effacent
  if (req.body?.fromAvailability === true) await prisma.availability.deleteMany({ where: { circleId: req.params.id } });
  res.json(result.plan);
});

// Plans créés dans un Cercle (supprimés avec lui ; un Plan pour plusieurs Cercles créé ailleurs reste)
async function circleOwnPlanIds(circleId: string): Promise<string[]> {
  return (await prisma.plan.findMany({ where: { circleId }, select: { id: true } })).map(p => p.id);
}

// Toggle delete vote — deletes circle if threshold reached
router.post('/:id/vote-delete', async (req: AuthRequest, res) => {
  const circleId = req.params.id;
  const userId = req.userId!;

  const member = await prisma.circleMember.findUnique({
    where: { userId_circleId: { userId, circleId } },
  });
  if (!member) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }

  const target = await prisma.circle.findUnique({ where: { id: circleId }, select: { creatorId: true, deletionMode: true } });
  if (target?.deletionMode === 'creator') {
    // Paramètre avancé : le créateur supprime seul, sans vote
    if (target.creatorId !== userId) {
      res.status(403).json({ error: 'Seul le créateur peut supprimer ce Cercle' });
      return;
    }
    const notice = await prepareCancelNotice(await circleOwnPlanIds(circleId), 'circle', userId);
    await purgeCircleFiles(circleId);
    await prisma.circle.delete({ where: { id: circleId } });
    res.json({ deleted: true });
    notice(req.app.get('io'));
    return;
  }

  const existing = await prisma.circleDeleteVote.findUnique({
    where: { userId_circleId: { userId, circleId } },
  });

  if (existing) {
    await prisma.circleDeleteVote.delete({ where: { userId_circleId: { userId, circleId } } });
  } else {
    await prisma.circleDeleteVote.create({ data: { userId, circleId } });
  }

  const circle = await prisma.circle.findUnique({
    where: { id: circleId },
    include: circleInclude,
  });
  if (!circle) { res.json({ deleted: true }); return; }

  const threshold = Math.ceil(circle.members.length / 2);
  const voteCount = circle.deleteVotes.length;

  if (voteCount >= threshold) {
    const notice = await prepareCancelNotice(await circleOwnPlanIds(circleId), 'circle', userId);
    await purgeCircleFiles(circleId);
    await prisma.circle.delete({ where: { id: circleId } });
    res.json({ deleted: true });
    notice(req.app.get('io'));
    return;
  }

  res.json({ deleted: false, circle, votes: voteCount, threshold });
});

// Quitter un Cercle de son plein gré. Si le créateur part et qu'il reste
// d'autres membres, le rôle de créateur passe au membre le plus ancien.
// Si le créateur part et qu'il était seul, le Cercle est supprimé.
router.post('/:id/leave', async (req: AuthRequest, res) => {
  const circleId = req.params.id;
  const userId = req.userId!;

  const member = await prisma.circleMember.findUnique({
    where: { userId_circleId: { userId, circleId } },
  });
  if (!member) { res.status(403).json({ error: 'Accès refusé' }); return; }

  const circle = await prisma.circle.findUnique({ where: { id: circleId } });
  if (!circle) { res.status(404).json({ error: 'Cercle introuvable' }); return; }
  // Cercle automatique d'une Organisation : la personne y serait remise aussitôt (lib/orgSync.ts)
  if (circle.orgKind === 'auto' && (await keptInAutoCircle(circleId, userId))) {
    res.status(409).json({ error: 'Ce groupe se remplit tout seul selon les rôles de l’Organisation. Pour en sortir, quitte la direction ou demande qu’on change ton rôle.', code: 'AUTO_CIRCLE' });
    return;
  }
  leaveCircleRoom(req.app.get('io'), userId, circleId);
  // Plans du Cercle auxquels la personne n'aura plus accès : un Plan pour plusieurs Cercles reste accessible
  // si elle est encore membre d'un autre de ses Cercles
  const [circlePlans, otherCircles] = await Promise.all([
    prisma.plan.findMany({ where: plansOfCircleWhere(circleId), select: { id: true, circleId: true, extraCircles: { select: { circleId: true } } } }),
    prisma.circleMember.findMany({ where: { userId, circleId: { not: circleId } }, select: { circleId: true } }),
  ]);
  const stillIn = new Set(otherCircles.map(c => c.circleId));
  const lost = circlePlans.filter(p => ![p.circleId, ...p.extraCircles.map(e => e.circleId)].some(id => id !== circleId && stillIn.has(id))).map(p => p.id);
  const lostPlans = { planId: { in: lost } };
  // Places occupées dans ces Plans : libérées par le départ (liste d'attente ensuite)
  const heldPlans = (await prisma.planMember.findMany({ where: { userId, rsvp: { not: 'out' }, ...lostPlans }, select: { planId: true } })).map(m => m.planId);
  const freeSpots = () => { for (const id of heldPlans) promoteFromWaitlist(req.app.get('io'), id).catch(e => console.error('[waitlist leave]', e)); };

  if (circle.creatorId === userId) {
    const nextMember = await nextCircleCreator(circleId, userId);

    if (!nextMember) {
      await purgeCircleFiles(circleId);
      await prisma.circle.delete({ where: { id: circleId } });
      res.json({ left: true, circleDeleted: true });
      return;
    }

    await removeFromGamesInPlans(lost, userId);
    await prisma.$transaction([
      prisma.circle.update({ where: { id: circleId }, data: { creatorId: nextMember.userId } }),
      prisma.circleMember.update({
        where: { userId_circleId: { userId: nextMember.userId, circleId } },
        data: { role: 'admin' },
      }),
      prisma.circleDeleteVote.deleteMany({ where: { userId, circleId } }),
      prisma.planMember.deleteMany({ where: { userId, ...lostPlans } }),
      prisma.planWaitlist.deleteMany({ where: { userId, ...lostPlans } }),
      prisma.volunteerSignup.deleteMany({ where: { userId, ...lostPlans } }),
      prisma.circleMember.delete({ where: { userId_circleId: { userId, circleId } } }),
    ]);
    res.json({ left: true, circleDeleted: false });
    freeSpots();
    return;
  }

  await removeFromGamesInPlans(lost, userId);
  await prisma.$transaction([
    prisma.circleDeleteVote.deleteMany({ where: { userId, circleId } }),
    prisma.planMember.deleteMany({ where: { userId, ...lostPlans } }),
    prisma.planWaitlist.deleteMany({ where: { userId, ...lostPlans } }),
    prisma.volunteerSignup.deleteMany({ where: { userId, ...lostPlans } }),
    prisma.circleMember.delete({ where: { userId_circleId: { userId, circleId } } }),
  ]);
  res.json({ left: true, circleDeleted: false });
  await afterCircleExit(req.app, req.params.id);
  freeSpots();
});

// POST /:id/code — nouveau code d'accès : l'ancien, les liens et les QR codes partagés ne marchent plus. Créateur et organisateurs
// du Cercle, ou administrateurs de son Organisation.
router.post('/:id/code', async (req: AuthRequest, res) => {
  const circle = await prisma.circle.findUnique({ where: { id: req.params.id }, select: { id: true, code: true, isPersonal: true, organisationId: true } });
  if (!circle) { res.status(404).json({ error: 'Cercle introuvable' }); return; }
  const orgAdmin = !!circle.organisationId && !!(await prisma.organisationMember.findFirst({ where: { organisationId: circle.organisationId, userId: req.userId!, isAdmin: true } }));
  if (!orgAdmin && !(await isCircleManager(req.userId!, circle.id))) { res.status(403).json({ error: 'Réservé au créateur et aux organisateurs du Cercle' }); return; }
  if (circle.isPersonal) { res.status(400).json({ error: 'Ce Cercle n’a pas de code à changer' }); return; }
  let code = generateCode();
  while (await prisma.circle.findUnique({ where: { code }, select: { id: true } })) code = generateCode();
  await prisma.circle.update({ where: { id: circle.id }, data: { code } });
  await prisma.circleChangeLog.create({ data: { circleId: circle.id, changedById: req.userId!, field: 'code', oldValue: circle.code, newValue: code } });
  res.json(await prisma.circle.findUnique({ where: { id: circle.id }, include: circleInclude }));
});

// DELETE /:id/members/:userId — retirer quelqu'un du Cercle : le créateur retire tout le monde, un organisateur les
// simples membres. Comme un départ ; la personne peut redemander à entrer (selon la règle d'admission du Cercle).
router.delete('/:id/members/:userId', async (req: AuthRequest, res) => {
  const circleId = req.params.id, target = req.params.userId, me = req.userId!;
  const circle = await prisma.circle.findUnique({ where: { id: circleId }, select: { creatorId: true, isPersonal: true } });
  if (!circle) { res.status(404).json({ error: 'Cercle introuvable' }); return; }
  if (!(await isCircleManager(me, circleId))) { res.status(403).json({ error: 'Réservé au créateur et aux organisateurs du Cercle' }); return; }
  if (target === me) { res.status(400).json({ error: 'Pour partir toi-même, utilise « Quitter ce Cercle »' }); return; }
  if (target === circle.creatorId) { res.status(403).json({ error: 'Le créateur du Cercle ne peut pas être retiré' }); return; }
  const member = await prisma.circleMember.findUnique({ where: { userId_circleId: { userId: target, circleId } } });
  if (!member) { res.status(404).json({ error: 'Membre introuvable' }); return; }
  if (member.role === 'organizer' && circle.creatorId !== me) { res.status(403).json({ error: 'Seul le créateur du Cercle retire un organisateur' }); return; }
  await detachFromCircle(req.app, circleId, target);
  await afterCircleExit(req.app, circleId);
  // Sa liste de Cercles se recharge (le Cercle disparaît) ; pas de bulle : les anciennes apps ne connaissent pas ce cas
  req.app.get('io')?.to(`user:${target}`).emit('circle-updated', { circleId });
  res.json({ ok: true });
});

// ─── Sondages de Cercle (caler une date avant de créer un Plan) ───────────
// Contrairement aux sondages d'un Plan (choix unique), le vote y est
// multiple : chaque membre coche toutes les options qui lui conviennent.

const circlePollInclude = {
  creator: { select: { id: true, pseudo: true } },
  options: {
    include: { votes: { include: { user: { select: { id: true, pseudo: true } } } } },
  },
  exclusions: { include: { user: { select: { id: true, pseudo: true } } } },
  declines: { include: { user: { select: { id: true, pseudo: true } } }, orderBy: { createdAt: 'asc' as const } },
  _count: { select: { messages: true } },
};

async function assertCircleMember(userId: string, circleId: string): Promise<boolean> {
  const m = await prisma.circleMember.findUnique({ where: { userId_circleId: { userId, circleId } } });
  return !!m;
}

// Un sondage est visible par les membres du Cercle, sauf ceux à qui il est caché (surprise).
// Pour un exclu, le sondage n'existe pas : 404, comme un Plan surprise.
type VisiblePoll =
  | { status: number; error: string }
  | { poll: { id: string; circleId: string; resolvedAt: Date | null; question: string } };

async function getVisiblePoll(pollId: string, userId: string): Promise<VisiblePoll> {
  const poll = await prisma.circlePoll.findUnique({
    where: { id: pollId },
    include: { exclusions: { select: { userId: true } }, options: { select: { eventDate: true } }, extraCircles: { select: { circleId: true } } },
  });
  if (!poll) return { status: 404, error: 'Sondage introuvable' };
  // Expiré mais pas encore supprimé par le job horaire : déjà considéré comme disparu
  if (pollExpiresAt(poll.createdAt, poll.options.map(o => o.eventDate)) <= new Date()) return { status: 404, error: 'Sondage terminé' };
  if (poll.exclusions.some(e => e.userId === userId)) return { status: 404, error: 'Sondage introuvable' };
  const inCircle = await prisma.circleMember.findFirst({ where: { userId, circleId: { in: [poll.circleId, ...poll.extraCircles.map(e => e.circleId)] } }, select: { userId: true } });
  if (!inCircle) return { status: 403, error: 'Accès refusé' };
  return { poll };
}

// Destinataires d'un sondage (temps réel, notifications) : membres du Cercle non exclus
async function pollAudience(pollId: string, circleId: string) {
  // Sondage pour plusieurs Cercles (« Pour qui ? ») : une personne n'apparaît qu'une fois, dans le premier de ses Cercles
  const extras = (await prisma.circlePollCircle.findMany({ where: { pollId }, select: { circleId: true } })).map(e => e.circleId);
  const order = [circleId, ...extras];
  const [members, exclusions] = await Promise.all([
    prisma.circleMember.findMany({
      where: { circleId: { in: order } },
      select: { userId: true, circleId: true, user: { select: { email: true, emailVerified: true, pseudo: true, notificationChannel: true, locale: true } } },
    }),
    prisma.circlePollExclusion.findMany({ where: { pollId }, select: { userId: true } }),
  ]);
  const excluded = new Set(exclusions.map(e => e.userId));
  const sorted = [...members].sort((a, b) => order.indexOf(a.circleId) - order.indexOf(b.circleId));
  const seen = new Set<string>();
  return sorted.filter(m => !excluded.has(m.userId) && !seen.has(m.userId) && !!seen.add(m.userId));
}

router.get('/:id/polls', async (req: AuthRequest, res) => {
  if (!(await assertCircleMember(req.userId!, req.params.id))) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  const polls = await prisma.circlePoll.findMany({
    where: { OR: [{ circleId: req.params.id }, { extraCircles: { some: { circleId: req.params.id } } }], resolvedAt: null, exclusions: { none: { userId: req.userId! } } },
    include: circlePollInclude,
    orderBy: { createdAt: 'desc' },
  });
  const now = new Date();
  res.json(polls.map(withExpiry).filter(p => p.expiresAt > now));
});

router.get('/polls/:pollId', async (req: AuthRequest, res) => {
  const access = await getVisiblePoll(req.params.pollId, req.userId!);
  if ('error' in access) { res.status(access.status).json({ error: access.error }); return; }
  const poll = await prisma.circlePoll.findUnique({ where: { id: req.params.pollId }, include: circlePollInclude });
  res.json(poll && withExpiry(poll));
});

router.post('/:id/polls', async (req: AuthRequest, res) => {
  if (!(await assertCircleMember(req.userId!, req.params.id))) {
    res.status(403).json({ error: 'Accès refusé' });
    return;
  }
  if (!(await canCreatePolls(req.userId!, req.params.id))) { res.status(403).json({ error: POLL_CREATION_RESERVED_ERROR }); return; }
  await createCirclePoll(req, res, req.params.id);
});

// Crée un sondage de dates et prévient. `org` : destinataires déjà vérifiés par « Pour qui ? » (lib/orgSync.ts)
export async function createCirclePoll(req: AuthRequest, res: any, circleId: string, org?: { extraIds: string[]; roleIds: string[]; excludedIds: string[] }) {
  const { question, options } = req.body;
  if (!question?.trim() || !Array.isArray(options)) {
    res.status(400).json({ error: 'Question et options requises' });
    return;
  }
  const validOptions = (options as { label?: string; eventDate?: string }[])
    .filter(o => o?.label?.trim());
  if (validOptions.length < 2) {
    res.status(400).json({ error: 'Au moins 2 options valides requises' });
    return;
  }
  const excl = org ? { ids: org.excludedIds } : await validateExclusions(circleId, req.userId!, req.body.excludedUserIds);
  if ('error' in excl) { res.status(400).json({ error: excl.error }); return; }

  const poll = await prisma.circlePoll.create({
    data: {
      question: question.trim(),
      circleId,
      creatorId: req.userId!,
      orgRoleIds: org?.roleIds ?? [],
      extraCircles: { create: (org?.extraIds ?? []).map(id => ({ circleId: id })) },
      options: {
        create: validOptions.map(o => ({
          label: o.label!.trim(),
          eventDate: o.eventDate ? new Date(o.eventDate) : null,
        })),
      },
      exclusions: { create: excl.ids.map(userId => ({ userId })) },
      surprise: !org && excl.ids.length > 0 && req.body.surprise !== false,
    },
    include: circlePollInclude,
  });
  res.json(withExpiry(poll));

  // Notifier les autres membres du cercle (hors exclus) — temps réel + email
  try {
    const io = req.app.get('io');
    const circle = await prisma.circle.findUnique({ where: { id: circleId }, select: { name: true } });
    for (const id of org?.extraIds ?? []) io?.to(`circle:${id}`).emit('circle-updated', { circleId: id });
    if (circle) {
      const otherMembers = (await pollAudience(poll.id, circleId)).filter(m => m.userId !== req.userId);

      if (io) {
        for (const m of otherMembers) {
          notifyUser(io, m.userId, {
            type: 'new_circle_poll',
            circleId: m.circleId,
            circleName: circle.name,
            from: poll.creator.pseudo,
            actorId: req.userId!,
            planTitle: poll.question,
            pollId: poll.id,
          });
        }
      }

      const recipients = await withoutMuted({ circleId }, otherMembers.filter(m => m.user.email && m.user.emailVerified && wantsEmail(m.user.notificationChannel, m.userId)), m => m.userId);
      await Promise.all(recipients.map(r => {
        const m = mail(parseLocale(r.user.locale) ?? 'fr');
        return resend.emails.send({
        from: FROM_EMAIL,
        to: r.user.email!,
        subject: m.s('newPoll.subject', { circle: circle.name, poll: poll.question }),
        html: `
          <div style="font-family:sans-serif;max-width:480px;margin:auto">
            <h2>${m.t('common.hello', { name: r.user.pseudo })}</h2>
            <p>${m.t('newPoll.text', { who: poll.creator.pseudo, circle: circle.name })}</p>
            <p style="font-size:16px;font-weight:600;margin:16px 0">${escapeHtml(poll.question)}</p>
            <p>${m.t('newPoll.hint')}</p>
            <a href="${APP_URL}/dashboard" style="display:inline-block;padding:12px 24px;background:#ea5a2b;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
              ${m.t('newPoll.button')}
            </a>
          ${notificationFooter('notification', m.locale)}
          </div>`,
      }).then(x => { if (x.error) console.error('[circle_poll email]', r.user.email, x.error); })
        .catch(e => console.error('[circle_poll email]', r.user.email, e));
      }));
    }
  } catch (e) {
    console.error('[circle_poll notify]', e);
  }
}

router.delete('/polls/:pollId', async (req: AuthRequest, res) => {
  const poll = await prisma.circlePoll.findUnique({ where: { id: req.params.pollId } });
  if (!poll) { res.status(404).json({ error: 'Sondage introuvable' }); return; }
  if (poll.creatorId !== req.userId) { res.status(403).json({ error: 'Réservé au créateur du sondage' }); return; }
  await prisma.circlePoll.delete({ where: { id: req.params.pollId } });
  res.json({ ok: true });
});

// Vote (bascule), plusieurs options possibles à la fois. Voter retire le « pas disponible ».
router.post('/polls/options/:optionId/vote', async (req: AuthRequest, res) => {
  const option = await prisma.circlePollOption.findUnique({
    where: { id: req.params.optionId },
    include: { poll: true },
  });
  if (!option) { res.status(404).json({ error: 'Option introuvable' }); return; }
  const access = await getVisiblePoll(option.pollId, req.userId!);
  if ('error' in access) { res.status(access.status).json({ error: access.error }); return; }
  if (option.poll.resolvedAt) { res.status(409).json({ error: 'Ce sondage est clos' }); return; }
  if (isPastOption(option.eventDate)) { res.status(400).json({ error: 'Cette date est déjà passée' }); return; }

  const existing = await prisma.circlePollVote.findUnique({
    where: { optionId_userId: { optionId: req.params.optionId, userId: req.userId! } },
  });
  if (existing) {
    await prisma.circlePollVote.delete({ where: { optionId_userId: { optionId: req.params.optionId, userId: req.userId! } } });
  } else {
    await prisma.$transaction([
      prisma.circlePollDecline.deleteMany({ where: { pollId: option.pollId, userId: req.userId! } }),
      prisma.circlePollVote.create({ data: { optionId: req.params.optionId, userId: req.userId! } }),
    ]);
  }

  const updatedPoll = await prisma.circlePoll.findUnique({ where: { id: option.pollId }, include: circlePollInclude });
  res.json(updatedPoll && withExpiry(updatedPoll));
});

// « Pas disponible » (bascule) — retire aussi les dates cochées
router.post('/polls/:pollId/decline', async (req: AuthRequest, res) => {
  const access = await getVisiblePoll(req.params.pollId, req.userId!);
  if ('error' in access) { res.status(access.status).json({ error: access.error }); return; }
  if (access.poll.resolvedAt) { res.status(409).json({ error: 'Ce sondage est clos' }); return; }
  const pollId = access.poll.id;
  const userId = req.userId!;

  const existing = await prisma.circlePollDecline.findUnique({ where: { pollId_userId: { pollId, userId } } });
  if (existing) {
    await prisma.circlePollDecline.delete({ where: { pollId_userId: { pollId, userId } } });
  } else {
    await prisma.$transaction([
      prisma.circlePollVote.deleteMany({ where: { userId, option: { pollId } } }),
      prisma.circlePollDecline.create({ data: { pollId, userId } }),
    ]);
  }
  const updatedPoll = await prisma.circlePoll.findUnique({ where: { id: pollId }, include: circlePollInclude });
  res.json(updatedPoll && withExpiry(updatedPoll));
});

// Le créateur du sondage ajoute des dates ; les personnes qui ont déjà répondu (dates cochées ou « Pas disponible »)
// sont prévenues, pour qu'elles regardent les nouvelles dates
const POLL_MAX_OPTIONS = 12;
router.post('/polls/:pollId/options', async (req: AuthRequest, res) => {
  const access = await getVisiblePoll(req.params.pollId, req.userId!);
  if ('error' in access) { res.status(access.status).json({ error: access.error }); return; }
  if (access.poll.resolvedAt) { res.status(409).json({ error: 'Ce sondage est clos' }); return; }
  const poll = await prisma.circlePoll.findUnique({
    where: { id: access.poll.id },
    select: { id: true, creatorId: true, circleId: true, question: true, options: { select: { eventDate: true } }, creator: { select: { pseudo: true } } },
  });
  if (!poll) { res.status(404).json({ error: 'Sondage introuvable' }); return; }
  if (poll.creatorId !== req.userId) { res.status(403).json({ error: 'Réservé au créateur du sondage' }); return; }
  const raw = Array.isArray(req.body?.options) ? (req.body.options as { label?: unknown; eventDate?: unknown }[]) : [];
  const taken = new Set(poll.options.map(o => o.eventDate?.getTime()));
  const fresh: { label: string; eventDate: Date }[] = [];
  for (const o of raw) {
    const label = typeof o?.label === 'string' ? o.label.trim().slice(0, 100) : '';
    const date = typeof o?.eventDate === 'string' ? new Date(o.eventDate) : null;
    if (!label || !date || isNaN(date.getTime())) continue;
    if (isPastOption(date)) { res.status(400).json({ error: 'Cette date est déjà passée' }); return; }
    // Une date déjà proposée n'est pas ajoutée une seconde fois
    if (taken.has(date.getTime())) continue;
    taken.add(date.getTime());
    fresh.push({ label, eventDate: date });
  }
  if (fresh.length === 0) { res.status(400).json({ error: 'Ajoute au moins une nouvelle date' }); return; }
  if (poll.options.length + fresh.length > POLL_MAX_OPTIONS) { res.status(400).json({ error: `${POLL_MAX_OPTIONS} dates au maximum par sondage` }); return; }
  await prisma.circlePollOption.createMany({ data: fresh.map(o => ({ ...o, pollId: poll.id })) });
  const updated = await prisma.circlePoll.findUnique({ where: { id: poll.id }, include: circlePollInclude });
  res.json(updated && withExpiry(updated));

  try {
    const io = req.app.get('io');
    const [circle, voters, declines] = await Promise.all([
      prisma.circle.findUnique({ where: { id: poll.circleId }, select: { name: true } }),
      prisma.circlePollVote.findMany({ where: { option: { pollId: poll.id } }, select: { userId: true } }),
      prisma.circlePollDecline.findMany({ where: { pollId: poll.id }, select: { userId: true } }),
    ]);
    const answered = new Set([...voters, ...declines].map(x => x.userId));
    const audience = await pollAudience(poll.id, poll.circleId);
    for (const m of audience) {
      if (m.userId === req.userId || !answered.has(m.userId)) continue;
      notifyUser(io, m.userId, {
        type: 'poll_dates_added', circleId: m.circleId, circleName: circle?.name, pollId: poll.id,
        planTitle: poll.question, from: poll.creator.pseudo, actorId: req.userId!,
      });
    }
  } catch (e) {
    console.error('[poll dates notify]', e);
  }
});

// ─── Chat du sondage ───────────────────────────────────────────────────────
const pollMessageInclude = { author: { select: { id: true, pseudo: true } }, reactions: { select: { emoji: true, userId: true } } };

router.get('/polls/:pollId/messages', async (req: AuthRequest, res) => {
  const access = await getVisiblePoll(req.params.pollId, req.userId!);
  if ('error' in access) { res.status(access.status).json({ error: access.error }); return; }
  const messages = await prisma.circlePollMessage.findMany({
    where: { pollId: access.poll.id },
    include: pollMessageInclude,
    orderBy: { createdAt: 'asc' },
    take: 300,
  });
  res.json(messages.map(withPlainContent));
});

router.post('/polls/:pollId/messages', async (req: AuthRequest, res) => {
  const access = await getVisiblePoll(req.params.pollId, req.userId!);
  if ('error' in access) { res.status(access.status).json({ error: access.error }); return; }
  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  if (!content || content.length > 2000) { res.status(400).json({ error: 'Message vide ou trop long (2000 caractères max)' }); return; }
  const poll = access.poll;
  if (poll.resolvedAt) { res.status(409).json({ error: 'Ce sondage est clos' }); return; }

  const message = withPlainContent(await prisma.circlePollMessage.create({
    data: { content: encryptMessage(content), pollId: poll.id, authorId: req.userId! },
    include: pollMessageInclude,
  }));
  countMessageSent();
  res.json(message);

  // Diffusion aux seuls membres qui voient le sondage (room user:* — pas de room à rejoindre)
  try {
    const io = req.app.get('io');
    if (!io) return;
    const [audience, circle] = await Promise.all([
      pollAudience(poll.id, poll.circleId),
      prisma.circle.findUnique({ where: { id: poll.circleId }, select: { name: true } }),
    ]);
    for (const m of audience) {
      io.to(`user:${m.userId}`).emit('poll-message', { pollId: poll.id, message });
      if (m.userId !== req.userId) {
        notifyUser(io, m.userId, {
          type: 'poll_message',
          circleId: m.circleId,
          circleName: circle?.name,
          pollId: poll.id,
          planTitle: poll.question,
          from: message.author.pseudo,
          actorId: req.userId!,
          preview: content.slice(0, 80),
        });
      }
    }
  } catch (e) {
    console.error('[poll_message notify]', e);
  }
});

// Modifier / supprimer son message dans le chat d'un sondage (15 minutes, lib/messageEdit.ts)
async function editPollMessage(req: AuthRequest, res: any, change: (text: string | null) => object | null) {
  const message = await prisma.circlePollMessage.findUnique({ where: { id: req.params.messageId } });
  const access = message && await getVisiblePoll(message.pollId, req.userId!);
  if (!message || !access || 'error' in access) { res.status(404).json({ error: 'Message introuvable' }); return; }
  const refused = checkMessageEdit(message, req.userId!);
  if (refused) { res.status(403).json({ error: refused }); return; }
  const data = change(cleanContent(req.body?.content));
  if (!data) { res.status(400).json({ error: 'Message vide ou trop long (2000 caractères max)' }); return; }
  const updated = withPlainContent(await prisma.circlePollMessage.update({ where: { id: message.id }, data, include: pollMessageInclude }));
  res.json(updated);
  try {
    const io = req.app.get('io');
    for (const m of await pollAudience(message.pollId, access.poll.circleId)) {
      io?.to(`user:${m.userId}`).emit('poll-message-updated', { pollId: message.pollId, message: updated });
    }
  } catch (e) {
    console.error('[poll message update]', e);
  }
}

// POST /polls/messages/:messageId/reactions {emoji} — ajoute ou retire sa réaction (liste commune, lib/reactions.ts)
router.post('/polls/messages/:messageId/reactions', async (req: AuthRequest, res) => {
  const message = await prisma.circlePollMessage.findUnique({ where: { id: req.params.messageId } });
  const access = message && await getVisiblePoll(message.pollId, req.userId!);
  if (!message || !access || 'error' in access || message.deletedAt) { res.status(404).json({ error: 'Message introuvable' }); return; }
  const emoji = req.body?.emoji;
  if (!isAllowedReaction(emoji)) { res.status(400).json({ error: 'Réaction invalide' }); return; }
  const key = { messageId_userId_emoji: { messageId: message.id, userId: req.userId!, emoji } };
  if (await prisma.circlePollMessageReaction.findUnique({ where: key })) await prisma.circlePollMessageReaction.delete({ where: key });
  else await prisma.circlePollMessageReaction.create({ data: { messageId: message.id, userId: req.userId!, emoji } }).catch(() => {});
  const updated = withPlainContent(await prisma.circlePollMessage.findUniqueOrThrow({ where: { id: message.id }, include: pollMessageInclude }));
  res.json(updated);
  try {
    const io = req.app.get('io');
    for (const m of await pollAudience(message.pollId, access.poll.circleId)) {
      io?.to(`user:${m.userId}`).emit('poll-message-updated', { pollId: message.pollId, message: updated });
    }
  } catch (e) {
    console.error('[poll message reaction]', e);
  }
});

router.put('/polls/messages/:messageId', (req: AuthRequest, res) =>
  editPollMessage(req, res, text => text ? { content: encryptMessage(text), editedAt: new Date() } : null));

router.delete('/polls/messages/:messageId', (req: AuthRequest, res) =>
  editPollMessage(req, res, () => ({ content: '', deletedAt: new Date() })));

// Convertit l'option gagnante d'un sondage en Plan (créateur du sondage, ou créateur/organisateurs du Cercle).
// Le chat du sondage est recopié au début du chat du Plan, puis le sondage est
// supprimé (il n'a plus d'utilité et ses données seraient conservées en double).
router.post('/polls/:pollId/convert', async (req: AuthRequest, res) => {
  const poll = await prisma.circlePoll.findUnique({ where: { id: req.params.pollId }, include: { options: true, exclusions: { select: { userId: true } }, extraCircles: { select: { circleId: true } } } });
  if (!poll) { res.status(404).json({ error: 'Sondage introuvable' }); return; }
  if (poll.resolvedAt) { res.status(409).json({ error: 'Ce sondage a déjà été converti' }); return; }
  // Le créateur du sondage le convertit s'il peut créer des Plans ; sinon (sondages ouverts à
  // tous, Plans réservés), le créateur du Cercle ou un organisateur le fait à sa place.
  const isManager = await isCircleManager(req.userId!, poll.circleId);
  if (!isManager) {
    if (poll.creatorId !== req.userId) { res.status(403).json({ error: 'Réservé au créateur du sondage et aux organisateurs du Cercle' }); return; }
    if (!(await canCreatePlans(req.userId!, poll.circleId))) { res.status(403).json({ error: PLAN_CREATION_RESERVED_ERROR }); return; }
  }

  const { optionId, title, description, endDate, location, maxParticipants, excludedUserIds, visibility, allowedUserIds, surprise, filesMode, guestInviteMode, companionsMax, deletionMode, disabledFeatures, enabledFeatures, editMode, importantInfo, importantInfoMode, recurrence, recurrenceUntil, membersVisibility } = req.body;
  const option = poll.options.find(o => o.id === optionId);
  if (!option) { res.status(400).json({ error: 'Option invalide' }); return; }
  if (isPastOption(option.eventDate)) { res.status(400).json({ error: 'Cette date est déjà passée' }); return; }
  if (pollExpiresAt(poll.createdAt, poll.options.map(o => o.eventDate)) <= new Date()) { res.status(404).json({ error: 'Sondage terminé' }); return; }

  const result = await createPlanInCircle(req.app, poll.circleId, req.userId!, {
    title, description, endDate, location, maxParticipants, excludedUserIds, visibility, allowedUserIds, surprise, filesMode, guestInviteMode, companionsMax, deletionMode, disabledFeatures, enabledFeatures, editMode, importantInfo, importantInfoMode, recurrence, recurrenceUntil, membersVisibility,
    eventDate: option.eventDate?.toISOString() ?? null,
  }, poll.extraCircles.length || poll.orgRoleIds.length
    // Sondage « Pour qui ? » : le Plan garde les mêmes destinataires
    ? { extraIds: poll.extraCircles.map(e => e.circleId), roleIds: poll.orgRoleIds, excludedIds: poll.exclusions.map(e => e.userId) }
    : undefined);
  if ('error' in result) { res.status(400).json({ error: result.error }); return; }

  const messages = await prisma.circlePollMessage.findMany({ where: { pollId: poll.id }, orderBy: { createdAt: 'asc' }, include: { reactions: true } });
  await prisma.$transaction([
    // Contenu recopié tel quel (déjà chiffré avec la même clé), réactions comprises
    ...messages.map(m => prisma.message.create({
      data: {
        content: m.content, authorId: m.authorId, planId: result.plan.id, createdAt: m.createdAt, editedAt: m.editedAt, deletedAt: m.deletedAt,
        reactions: { create: m.reactions.map(r => ({ emoji: r.emoji, userId: r.userId })) },
      },
    })),
    prisma.circlePoll.delete({ where: { id: poll.id } }),
  ]);

  res.json(result.plan);
});

export default router;
