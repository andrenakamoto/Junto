import { NextFunction, Request, Response } from 'express';
import prisma from './prisma';
import { PlanSection, touchPlanSection } from './planActivity';
import { notifyPlanActivity, PlanActivityKind } from './planNotifications';

// Rafraîchissement en temps réel : après chaque écriture réussie, on prévient les écrans
// concernés, qui rechargent eux-mêmes ce qu'ils affichent (les règles d'accès restent donc
// appliquées par les routes GET — un exclu d'un Plan surprise ne reçoit que des identifiants
// qu'il ne peut pas ouvrir).
//   plan-updated   { planId }   → room plan:{id}   (membres qui ont le Plan ouvert)
//   circle-updated { circleId } → room circle:{id} (listes de Plans, demandes, sondages…)

// section : onglet du Plan concerné, pour les pastilles « nouveau » (lib/planActivity.ts)
// activity : notification aux participants (lib/planNotifications.ts) — « file » devient
// photo ou fichier selon le fichier envoyé
export type WriteTarget = {
  planId?: string; circleId?: string; circleWide?: boolean; section?: PlanSection;
  /** Plan pour plusieurs Cercles : autres Cercles dont les listes se rechargent aussi */
  extraCircleIds?: string[];
  activity?: PlanActivityKind | 'file';
} | null;

export function broadcastWrites(resolve: (req: Request) => Promise<WriteTarget>) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'GET') return next();
    let target: WriteTarget = null;
    try {
      // Résolu AVANT la route : la ressource peut être supprimée par la requête elle-même
      target = await resolve(req);
    } catch {
      target = null;
    }
    if (target) {
      res.on('finish', () => {
        if (res.statusCode >= 400 || !target) return;
        const io = req.app.get('io');
        if (!io) return;
        if (target.planId && target.section) touchPlanSection(target.planId, target.section, (req as any).userId);
        const actor = { id: (req as any).userId as string, pseudo: (req as any).pseudo as string };
        if (target.planId && target.activity && actor.id && actor.pseudo) {
          const kind = target.activity === 'file'
            ? ((req as any).file?.mimetype?.startsWith('image/') ? 'photo_added' : 'file_added')
            : target.activity;
          notifyPlanActivity(io, target.planId, actor, kind).catch(e => console.error('[plan activity notify]', e));
        }
        // section : les écrans qui ne dépendent que d'une rubrique (Idées) ne rechargent qu'elle
        if (target.planId) io.to(`plan:${target.planId}`).emit('plan-updated', { planId: target.planId, section: target.section });
        if (target.circleId && target.circleWide !== false && !throttledForLists(target)) {
          for (const id of [target.circleId, ...(target.extraCircleIds ?? [])]) io.to(`circle:${id}`).emit('circle-updated', { circleId: id });
        }
      });
    }
    next();
  };
}

// Rubriques à écritures très rapprochées (séance d'Idées projetée) : les listes des Cercles (ordre par
// activité, pastilles) ne sont rafraîchies qu'une fois par minute et par Plan, comme pour le chat
const LIST_THROTTLED_SECTIONS = new Set<PlanSection>(['idees']);
const listRefresh = new Map<string, number>();
function throttledForLists(target: NonNullable<WriteTarget>): boolean {
  if (!target.planId || !target.section || !LIST_THROTTLED_SECTIONS.has(target.section)) return false;
  const now = Date.now();
  if (now - (listRefresh.get(target.planId) ?? 0) < 60_000) return true;
  listRefresh.set(target.planId, now);
  if (listRefresh.size > 5000) for (const [k, t] of listRefresh) if (now - t > 60_000) listRefresh.delete(k);
  return false;
}

const segments = (req: Request) => req.path.split('/').filter(Boolean);

async function planTarget(planId: string | undefined, circleWide: boolean, section?: PlanSection, activity?: PlanActivityKind | 'file'): Promise<WriteTarget> {
  if (!planId) return null;
  const plan = await prisma.plan.findUnique({ where: { id: planId }, select: { id: true, circleId: true, extraCircles: { select: { circleId: true } } } });
  // Une activité dans un onglet rafraîchit aussi la liste du Cercle, pour la pastille de la carte
  return plan ? { planId: plan.id, circleId: plan.circleId, extraCircleIds: plan.extraCircles.map(e => e.circleId), circleWide: circleWide || !!section, section, activity } : null;
}

// Notification d'activité pour POST|PUT /api/plans/:id/<b>. Pas pour join / rsvp / lien
// invité (notifications d'arrivée et de désistement, lib/planNotifications.ts), ni pour
// les votes, les demandes de suppression ou le « vu ».
const PLAN_SUBROUTE_ACTIVITY: Record<string, PlanActivityKind> = {
  items: 'item_added', shifts: 'shift_added', polls: 'poll_created', expenses: 'expense_added', reimbursements: 'reimbursement_added',
};

// Onglet concerné par /api/plans/:id/<b>
const PLAN_SUBROUTE_SECTION: Record<string, PlanSection> = {
  join: 'membres', rsvp: 'membres', leave: 'membres', party: 'membres',
  shifts: 'benevoles', tasks: 'taches', suppliers: 'fournisseurs', equipment: 'materiel', 'task-groups': 'taches', program: 'deroule', ideas: 'idees', 'idea-columns': 'idees', polls: 'votes', matches: 'votes', items: 'depenses', expenses: 'depenses', reimbursements: 'depenses',
};

// Routes /api/plans
export async function resolvePlanWrite(req: Request): Promise<WriteTarget> {
  const [a, b, c] = segments(req);
  if (a === 'guest-invite') {
    if (c !== 'accept') return null;
    const link = await prisma.planGuestLink.findUnique({ where: { token: b }, select: { planId: true } });
    return planTarget(link?.planId, true, 'membres');
  }
  if (a === 'polls' && !c) {
    const poll = await prisma.poll.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(poll?.planId, false, 'votes');
  }
  if (a === 'polls' && c === 'vote') {
    const option = await prisma.pollOption.findUnique({ where: { id: b }, select: { poll: { select: { planId: true } } } });
    return planTarget(option?.poll.planId, false, 'votes');
  }
  // Match de groupe : /matches/:matchId/… et /matches/options/:optionId/… (un oui / non ne crée pas de
  // pastille ; les notifications sont envoyées par les routes)
  // « Qui s'y colle ? » : /wheels/:wheelId/… (le lancement émet en plus « wheel-spin » depuis la route)
  // Assemblée : /assembly/items/:itemId/… et /assembly/candidates/:id (rechargement seulement, les
  // notifications sont envoyées par les routes)
  if (a === 'assembly') {
    if (b === 'items') {
      const item = await prisma.assemblyItem.findUnique({ where: { id: c }, select: { assembly: { select: { planId: true } } } });
      return planTarget(item?.assembly.planId, false);
    }
    if (b === 'candidates') {
      const cand = await prisma.assemblyCandidate.findUnique({ where: { id: c }, select: { item: { select: { assembly: { select: { planId: true } } } } } });
      return planTarget(cand?.item.assembly.planId, false);
    }
    return null;
  }
  // Quiz : ses routes émettent elles-mêmes « quiz-updated » (une réponse par joueur : pas de rechargement du Plan)
  if (a === 'quiz') return null;
  if (a === 'wheels') {
    const wheel = await prisma.wheel.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(wheel?.planId, false);
  }
  if (a === 'matches') {
    const d = segments(req)[3];
    if (b === 'options') {
      const option = await prisma.matchOption.findUnique({ where: { id: c }, select: { match: { select: { planId: true } } } });
      return planTarget(option?.match.planId, false, d === 'swipe' ? undefined : 'votes');
    }
    const match = await prisma.matchPoll.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(match?.planId, c === 'choose', 'votes');
  }
  // Transports publics : voyages partagés (rechargement de la rubrique Trajets) ; mes arrêts ne concernent que moi
  if (a === 'transit-groups') {
    const group = await prisma.transitGroup.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(group?.planId, false, 'trajets');
  }
  if (b === 'transit') return c === 'groups' ? planTarget(a, false, 'trajets') : null;
  if (a === 'items') {
    const item = await prisma.bringItem.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(item?.planId, false, 'depenses', 'items_updated');
  }
  // Compteur de points : /scores/:gameId/…
  if (a === 'scores') {
    const game = await prisma.scoreGame.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(game?.planId, false);
  }
  if (a === 'shifts') {
    // Commentaire d'un poste supprimé
    if (b === 'comments') {
      const comment = await prisma.volunteerShiftComment.findUnique({ where: { id: c }, select: { planId: true } });
      return planTarget(comment?.planId, false, 'benevoles');
    }
    // Postes des bénévoles ; une inscription peut changer la réponse au Plan (liste du Cercle)
    const shift = await prisma.volunteerShift.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(shift?.planId, c === 'signup', 'benevoles');
  }
  // Tâches : /tasks/:taskId/…, /tasks/comments/:commentId, /task-groups/:groupId
  if (a === 'tasks') {
    if (b === 'comments') {
      const comment = await prisma.planTaskComment.findUnique({ where: { id: c }, select: { planId: true } });
      return planTarget(comment?.planId, false, 'taches');
    }
    const task = await prisma.planTask.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(task?.planId, false, 'taches');
  }
  // Matériel : /equipment/:bookingId
  if (a === 'equipment') {
    const booking = await prisma.equipmentBooking.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(booking?.planId ?? undefined, false, 'materiel');
  }
  // Fournisseurs : /suppliers/:entryId/…, /suppliers/comments/:id, /suppliers/documents/:id
  if (a === 'suppliers') {
    if (b === 'comments') {
      const comment = await prisma.planSupplierComment.findUnique({ where: { id: c }, select: { planId: true } });
      return planTarget(comment?.planId, false, 'fournisseurs');
    }
    if (b === 'documents') {
      const doc = await prisma.supplierDocument.findUnique({ where: { id: c }, select: { planId: true } });
      return planTarget(doc?.planId, false, 'fournisseurs');
    }
    const entry = await prisma.planSupplier.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(entry?.planId, false, 'fournisseurs');
  }
  // Idées : /ideas/:ideaId/…, /idea-columns/:columnId/…
  if (a === 'ideas') {
    const idea = await prisma.idea.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(idea?.planId, false, 'idees');
  }
  if (a === 'idea-columns') {
    const column = await prisma.ideaColumn.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(column?.planId, false, 'idees');
  }
  // Déroulé : /program/:itemId/…
  if (a === 'program') {
    const item = await prisma.planProgramItem.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(item?.planId, false, 'deroule');
  }
  if (a === 'task-docs') {
    const doc = await prisma.attachment.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(doc?.planId, false, 'taches');
  }
  if (a === 'task-groups') {
    const group = await prisma.planTaskGroup.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(group?.planId, false, 'taches');
  }
  if (a === 'expenses') {
    const expense = await prisma.expense.findUnique({ where: { id: b }, select: { planId: true } });
    return planTarget(expense?.planId, false, 'depenses', req.method === 'DELETE' ? 'expense_deleted' : undefined);
  }
  // « seen » ne concerne que la personne : surtout pas de diffusion (chaque écran
  // rechargerait puis marquerait « vu » à son tour, en boucle)
  if (a === 'messages' || b === 'guest-link' || b === 'seen') return null;
  // Père Noël secret : rechargement seulement — pas de pastille ni d'activité (tout y est privé)
  if (b === 'santa') return planTarget(a, false);
  // Plan mystère : rechargement (le dévoilement change le titre : liste du Cercle comprise) ; notifications envoyées par lib/mystery.ts
  if (b === 'mystery') return planTarget(a, true);
  // Killer, équipes, cagnotte : rechargement seulement (leurs notifications sont envoyées par les routes)
  if (b === 'quiz') return null;
  if (b === 'killer' || b === 'teams' || b === 'pot' || b === 'words' || b === 'assembly') return planTarget(a, false);
  // Informations importantes : onglet Infos, notification aux participants
  if (b === 'important-info') return planTarget(a, false, 'infos', 'important_info_updated');
  // PUT /:id (modification du Plan) → onglet Infos ; DELETE /:id → aucun
  const section = !b ? (req.method === 'PUT' ? 'infos' : undefined) : PLAN_SUBROUTE_SECTION[b];
  const activity = !b ? (req.method === 'PUT' ? 'plan_edited' : undefined) : (req.method === 'POST' ? PLAN_SUBROUTE_ACTIVITY[b] : undefined);
  // /:id (modification) et /:id/{join,rsvp,vote-delete} changent aussi la liste du Cercle
  return planTarget(a, !b || ['join', 'rsvp', 'vote-delete', 'skip', 'recurrence', 'waitlist'].includes(b), section, activity);
}

// Routes /api/circles
export async function resolveCircleWrite(req: Request): Promise<WriteTarget> {
  const [a, b, c] = segments(req);
  if (!a) return null; // création : la room est rejointe dans la route
  if (a === 'invitations') return null; // invitations reçues : diffusion faite dans la route
  if (a === 'join') {
    const { code } = req.body ?? {};
    if (typeof code !== 'string') return null;
    const circle = await prisma.circle.findUnique({ where: { code: code.trim().toUpperCase() }, select: { id: true } });
    return circle ? { circleId: circle.id } : null;
  }
  if (a === 'polls') {
    // Chat du sondage (envoi, modification, suppression) : diffusé à part (poll-message*)
    if (c === 'messages' || b === 'messages') return null;
    if (b === 'options') {
      const option = await prisma.circlePollOption.findUnique({ where: { id: c }, select: { poll: { select: { circleId: true, extraCircles: { select: { circleId: true } } } } } });
      return option ? { circleId: option.poll.circleId, extraCircleIds: option.poll.extraCircles.map(e => e.circleId) } : null;
    }
    const poll = await prisma.circlePoll.findUnique({ where: { id: b }, select: { circleId: true, extraCircles: { select: { circleId: true } } } });
    return poll ? { circleId: poll.circleId, extraCircleIds: poll.extraCircles.map(e => e.circleId) } : null;
  }
  return { circleId: a };
}

// Routes /api/attachments
export async function resolveAttachmentWrite(req: Request): Promise<WriteTarget> {
  const [a, b] = segments(req);
  // POST /plans/:planId = envoi d'un fichier (photo ou autre)
  // (?via=chat : la photo part dans un message du chat, qui notifie déjà — pas de 2e notification)
  // (?via=match : photo d'une proposition de match, ni onglet Infos ni notification)
  if (a === 'plans' && req.query.via === 'match') return null;
  // (?via=taches : document de la rubrique Tâches, notification envoyée par la route)
  if (a === 'plans' && req.query.via === 'taches') return b && !segments(req)[2] ? planTarget(b, false, 'taches') : null;
  if (a === 'plans') return b && !segments(req)[2] ? planTarget(b, false, 'infos', req.method === 'POST' && req.query.via !== 'chat' ? 'file' : undefined) : null;
  const att = await prisma.attachment.findUnique({ where: { id: a }, select: { planId: true, section: true } });
  return planTarget(att?.planId, false, att?.section === 'taches' ? 'taches' : 'infos');
}

// Garder les rooms de Cercle à jour pour les sockets déjà connectés
export function joinCircleRoom(io: any, userId: string, circleId: string) {
  io?.in(`user:${userId}`).socketsJoin(`circle:${circleId}`);
}
export function leaveCircleRoom(io: any, userId: string, circleId: string) {
  io?.in(`user:${userId}`).socketsLeave(`circle:${circleId}`);
}
