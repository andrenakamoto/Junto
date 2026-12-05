import crypto from 'crypto';
import prisma from '../prisma';
import { isCircleManager } from '../circleRoles';
import { isAnnoncePlan } from '../planSource';
import { isPlanEnded } from '../planLifecycle';
import { occupiedCount } from '../waitlist';
import { isCategory, isRegion } from './model';
import { discoverCache } from './sync';
import { withCoords } from './geo';
import type { Region } from './model';
import { promises as fs } from 'fs';
import { randomUUID } from 'crypto';
import { readStored } from '../storage';
import { POSTER_PREFIX, ensureImageDir, imageFile, largeImageFile, shrinkImage } from './images';

// Publier un Plan dans Découvrir (2026-10-23) : réservé aux comptes autorisés à la main dans le panneau admin
// (User.canPublishDiscover, ou administrateur), créateurs du Plan ou gestionnaires de son Cercle, pour un Plan en
// Mode annonce (liste des participants réservée) avec une date de début. L'annonce (DiscoverEvent.planId) suit le
// Plan : titre, dates et lieu mis à jour à chaque modification, « complet » calculé à la lecture, inscription par le
// lien d'invitation du Plan (réponse avec ou sans compte), supprimée avec le Plan.

export const PLAN_SOURCE_KEY = 'evly-plans';

type PublishablePlan = { id: string; creatorId: string; circleId: string; membersVisibility: string; eventDate: Date | null; endDate: Date };

export async function canPublishPlan(userId: string, plan: { creatorId: string; circleId: string }): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { canPublishDiscover: true, isAdmin: true } });
  if (!user?.canPublishDiscover && !user?.isAdmin) return false;
  return plan.creatorId === userId || await isCircleManager(userId, plan.circleId);
}

// Pourquoi un Plan ne peut pas (encore) être publié (code lu par l'app), ou null
export type PublishBlocker = 'annonce' | 'date' | 'ended';
export function publishBlocker(plan: PublishablePlan): PublishBlocker | null {
  if (!isAnnoncePlan(plan)) return 'annonce';
  if (!plan.eventDate) return 'date';
  if (isPlanEnded(plan.endDate)) return 'ended';
  return null;
}
const BLOCKER_ERRORS: Record<PublishBlocker, string> = {
  annonce: 'Active d’abord le Mode annonce de l’événement (Modifier › Fonctions)',
  date: 'L’événement doit avoir une date de début',
  ended: 'Cet événement est terminé',
};

function fields(plan: { title: string; location: string | null; eventDate: Date | null; endDate: Date }) {
  const startAt = plan.eventDate ?? plan.endDate;
  return {
    title: plan.title.slice(0, 160), place: plan.location?.slice(0, 120) ?? null, city: null,
    startAt, endAt: plan.endDate, multiDay: plan.endDate.getTime() - startAt.getTime() > 26 * 3600e3,
  };
}

export async function publishPlan(planId: string, region: unknown, category: unknown, userId: string) {
  if (!isRegion(region)) return { error: 'Région invalide' };
  if (!isCategory(category)) return { error: 'Catégorie invalide' };
  const plan = await prisma.plan.findUnique({ where: { id: planId } });
  if (!plan) return { error: 'Événement introuvable' };
  const blocker = publishBlocker(plan);
  if (blocker) return { error: BLOCKER_ERRORS[blocker] };
  const source = await prisma.discoverSource.findUnique({ where: { key: PLAN_SOURCE_KEY }, select: { id: true } });
  if (!source) return { error: 'Découvrir indisponible' };
  // Position d'après le lieu du Plan (« Salle communale, Nyon ») : Découvrir par lieu et rayon
  const data = withCoords({ ...fields(plan), latitude: null, longitude: null, region, category, family: category === 'famille', state: 'published' }, region);
  await prisma.discoverEvent.upsert({
    where: { planId },
    create: { ...data, planId, sourceId: source.id, externalId: planId, createdById: userId },
    update: data,
  });
  await syncPlanPoster(planId).catch(e => console.error('[discover poster]', e));
  discoverCache.clear();
  return { ok: true };
}

async function removeImage(key: string | null) {
  if (!key) return;
  await fs.rm(imageFile(key), { force: true });
  await fs.rm(largeImageFile(key), { force: true });
}

// Image de l'annonce (2026-12-05) = l'affiche du Plan (pièce jointe « affiche-… »), copiée et réduite comme les images
// d'Eventfrog (Découvrir est public : jamais l'adresse du fichier du Plan). Sans affiche, pas d'image.
export async function syncPlanPoster(planId: string) {
  const ev = await prisma.discoverEvent.findUnique({ where: { planId }, select: { id: true, imageKey: true, imageSource: true } });
  if (!ev) return;
  const poster = await prisma.attachment.findFirst({
    where: { planId, name: { startsWith: 'affiche-' }, resourceType: 'image' }, orderBy: { createdAt: 'desc' },
  });
  const source = poster ? POSTER_PREFIX + poster.id : null;
  if (ev.imageSource === source && (!source || ev.imageKey)) return;
  let key: string | null = null;
  if (poster) {
    await ensureImageDir();
    key = randomUUID();
    await fs.writeFile(imageFile(key), await shrinkImage(await readStored(poster)));
  }
  await prisma.discoverEvent.update({ where: { id: ev.id }, data: { imageKey: key, imageSource: source, imageCredit: null } });
  await removeImage(ev.imageKey);
  discoverCache.clear();
}

export async function unpublishPlan(planId: string) {
  const ev = await prisma.discoverEvent.findUnique({ where: { planId }, select: { imageKey: true } });
  await prisma.discoverEvent.deleteMany({ where: { planId } });
  await removeImage(ev?.imageKey ?? null).catch(() => {});
  discoverCache.clear();
}

// Après une modification du Plan : l'annonce suit (ou disparaît si le Plan n'est plus publiable)
export async function refreshPlanDiscover(planId: string) {
  const link = await prisma.discoverEvent.findUnique({ where: { planId }, select: { id: true, region: true } });
  if (!link) return;
  const plan = await prisma.plan.findUnique({ where: { id: planId } });
  if (!plan || publishBlocker(plan)) { await unpublishPlan(planId); return; }
  await prisma.discoverEvent.update({ where: { id: link.id }, data: withCoords({ ...fields(plan), latitude: null, longitude: null }, link.region as Region) });
  await syncPlanPoster(planId).catch(e => console.error('[discover poster]', e));
  discoverCache.clear();
}

// Lecture publique : lien d'inscription (invitation du Plan, créée au besoin) et « complet » en direct
export async function planSignup(planId: string): Promise<{ signupPath: string; full: boolean } | null> {
  const plan = await prisma.plan.findUnique({ where: { id: planId }, select: { id: true, maxParticipants: true } });
  if (!plan) return null;
  const link = await prisma.planGuestLink.upsert({
    where: { planId }, create: { planId, token: crypto.randomBytes(18).toString('base64url') }, update: {},
  });
  const full = plan.maxParticipants !== null && await occupiedCount(planId) >= plan.maxParticipants;
  return { signupPath: `/invitation?token=${link.token}`, full };
}
