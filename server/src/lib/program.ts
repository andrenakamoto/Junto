import prisma from './prisma';
import { isCircleManager } from './circleRoles';
import { notifyUser } from './push';

// Déroulé d'un Plan (fonction à activer « deroule », pour un Plan réservé à l'équipe d'organisation) : les
// moments de l'événement dans l'ordre (accueil, discours, repas…). Chaque moment a une durée et commence à la fin
// du précédent — le premier au début du Plan —, sauf s'il a une heure fixe : changer une durée décale toute la
// suite. Un moment « en parallèle » (2026-12-02, demande de l'utilisateur) a une heure fixe et se déroule en même temps que
// les autres sans décaler la suite. Un moment à heure fixe se range à sa place dans la frise d'après son heure. Le soir même : moment en cours et suivant mis en évidence, « +15 min » quand on prend du retard, rappel
// aux responsables une heure et 10 minutes avant leur moment, notification quand on leur confie un moment ou que son heure
// ou son lieu change (2026-12-03). Feuille de route PDF (lib/programPdf.ts).

export const PROGRAM_FEATURE = 'deroule';
export const PROGRAM_TITLE_MAX = 120;
export const PROGRAM_TEXT_MAX = 1000;
export const PROGRAM_PLACE_MAX = 100;
export const PROGRAM_MAX_ITEMS = 100;
export const DURATION_MAX = 24 * 60;
export const PROGRAM_DISABLED_ERROR = 'Le déroulé n’est pas activé pour cet événement';
export const PROGRAM_REMINDER_MS = 10 * 60 * 1000;
export const PROGRAM_HOUR_REMINDER_MS = 60 * 60 * 1000;
// Rappel d'une heure : les moments de la personne dans les 3 heures suivantes sont réunis dans un seul message
export const PROGRAM_HOUR_GROUP_MS = 3 * 60 * 60 * 1000;

export function programEnabled(plan: { enabledFeatures: string[] }): boolean {
  return plan.enabledFeatures.includes(PROGRAM_FEATURE);
}

export async function canManageProgram(userId: string, plan: { creatorId: string; circleId: string }): Promise<boolean> {
  return plan.creatorId === userId || isCircleManager(userId, plan.circleId);
}

export type ProgramAudience = 'guests' | 'team';
export const PROGRAM_AUDIENCES: ProgramAudience[] = ['guests', 'team'];

export interface ProgramInput {
  title: string;
  durationMin: number;
  fixedStart: Date | null;
  parallel: boolean;
  /** null : inchangé (anciennes apps, qui ne l'envoient pas) */
  audience: ProgramAudience | null;
  place: string | null;
  tech: string | null;
  note: string | null;
  assigneeIds: string[];
}

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

export function parseProgramInput(body: any): ProgramInput | { error: string } {
  const title = text(body?.title) ?? '';
  if (!title) return { error: 'Nom du moment requis' };
  if (title.length > PROGRAM_TITLE_MAX) return { error: `Nom du moment : ${PROGRAM_TITLE_MAX} caractères maximum` };
  const durationMin = Number(body?.durationMin ?? 30);
  if (!Number.isInteger(durationMin) || durationMin < 0 || durationMin > DURATION_MAX) return { error: 'Durée invalide' };
  let fixedStart: Date | null = null;
  if (body?.fixedStart !== undefined && body?.fixedStart !== null && body?.fixedStart !== '') {
    if (typeof body.fixedStart !== 'string' || isNaN(new Date(body.fixedStart).getTime())) return { error: 'Heure invalide' };
    fixedStart = new Date(body.fixedStart);
  }
  const place = text(body?.place);
  if (place && place.length > PROGRAM_PLACE_MAX) return { error: `Lieu : ${PROGRAM_PLACE_MAX} caractères maximum` };
  const tech = text(body?.tech);
  const note = text(body?.note);
  if ((tech?.length ?? 0) > PROGRAM_TEXT_MAX || (note?.length ?? 0) > PROGRAM_TEXT_MAX) return { error: `Détails : ${PROGRAM_TEXT_MAX} caractères maximum` };
  const ids = body?.assigneeIds ?? [];
  if (!Array.isArray(ids) || ids.length > 10 || ids.some((x: unknown) => typeof x !== 'string')) return { error: 'Responsables : 10 au plus' };
  // En parallèle : seulement avec une heure (sinon il commencerait à la fin du précédent, donc en séquence)
  const parallel = body?.parallel === true && fixedStart !== null;
  const audience = PROGRAM_AUDIENCES.includes(body?.audience) ? body.audience as ProgramAudience : null;
  return { title, durationMin, fixedStart, parallel, audience, place, tech, note, assigneeIds: [...new Set(ids as string[])] };
}

export interface Timed { start: Date | null; end: Date | null }

// Heures de chaque moment : heure fixe, sinon fin du moment précédent (le premier : début du Plan). Un moment en
// parallèle ne décale pas la suite : le suivant commence à la fin du dernier moment en séquence.
export function scheduleItems<T extends { durationMin: number; fixedStart: Date | null; parallel?: boolean }>(items: T[], planStart: Date | null): (T & Timed)[] {
  let cursor = planStart;
  return items.map(item => {
    const parallel = !!item.parallel && !!item.fixedStart;
    const start = item.fixedStart ?? cursor;
    const end = start ? new Date(start.getTime() + item.durationMin * 60000) : null;
    if (!parallel) cursor = end;
    return { ...item, start, end };
  });
}

// Place d'un moment à heure fixe dans la frise : avant le premier moment qui commence plus tard (à heure égale, après)
export function indexForStart(scheduled: Timed[], start: Date): number {
  const i = scheduled.findIndex(x => x.start !== null && x.start.getTime() > start.getTime());
  return i < 0 ? scheduled.length : i;
}

// « +15 min » : `extend` prolonge le moment (en cours) ; `shift` le fait commencer plus tard, avec la suite.
// Renvoie les changements à appliquer (durée d'un moment, heure fixe d'un autre).
export function delayChanges<T extends { id: string; durationMin: number; fixedStart: Date | null; parallel?: boolean }>(
  items: T[], itemId: string, minutes: number, mode: 'extend' | 'shift', planStart: Date | null,
): { id: string; durationMin?: number; fixedStart?: Date }[] | null {
  const i = items.findIndex(x => x.id === itemId);
  if (i < 0) return null;
  const item = items[i];
  if (mode === 'extend') return [{ id: item.id, durationMin: Math.min(DURATION_MAX, Math.max(0, item.durationMin + minutes)) }];
  if (item.fixedStart) return [{ id: item.id, fixedStart: new Date(item.fixedStart.getTime() + minutes * 60000) }];
  // Le moment en séquence qui le précède s'allonge (un moment en parallèle ne décale rien)
  let p = i - 1;
  while (p >= 0 && items[p].parallel && items[p].fixedStart) p--;
  if (p >= 0) return [{ id: items[p].id, durationMin: Math.min(DURATION_MAX, Math.max(0, items[p].durationMin + minutes)) }];
  // Premier moment sans heure fixe : il prend le début du Plan décalé
  return planStart ? [{ id: item.id, fixedStart: new Date(planStart.getTime() + minutes * 60000) }] : null;
}

// Déplacer d'un cran : nouvel ordre des identifiants
export function moveItem(ids: string[], itemId: string, dir: 'up' | 'down'): string[] {
  const i = ids.indexOf(itemId);
  const j = dir === 'up' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return ids;
  const out = [...ids];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

// Rappel : moment qui commence dans les 10 prochaines minutes, pas encore rappelé pour cette heure-là
export function reminderDueFor(item: Timed & { remindedStart: Date | null }, now: number): boolean {
  if (!item.start) return false;
  const t = item.start.getTime();
  return t > now && t - now <= PROGRAM_REMINDER_MS && item.remindedStart?.getTime() !== t;
}

/** « 18h30 », heure suisse (aperçus des notifications) */
export function hhmm(d: Date): string {
  return new Intl.DateTimeFormat('fr-CH', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' }).format(d).replace(':', 'h');
}

export function reminderText(title: string, start: Date, now = Date.now()): string {
  const mins = Math.max(1, Math.round((start.getTime() - now) / 60000));
  return `🎬 « ${title} » commence à ${hhmm(start)}, dans ${mins} minutes`;
}

/** Rappel d'une heure : un moment, ou la liste des prochains */
export function hourReminderText(items: { title: string; start: Date }[], now = Date.now()): string {
  if (items.length === 1) {
    const mins = Math.max(1, Math.round((items[0].start.getTime() - now) / 60000));
    return `⏰ Ton moment « ${items[0].title} » commence à ${hhmm(items[0].start)}, dans ${mins} minutes`;
  }
  return `⏰ Tes prochains moments : ${items.map(i => `${hhmm(i.start)} ${i.title}`).join(' · ')}`;
}

/** « 18h00 – 18h30 », ou « 18h00 » pour un moment sans durée */
export function slotText(start: Date | null, end: Date | null): string | null {
  if (!start) return null;
  return end && end.getTime() > start.getTime() ? `${hhmm(start)} – ${hhmm(end)}` : hhmm(start);
}

// Rappel d'une heure : un moment de la personne commence dans l'heure (et pas dans les 10 minutes, où le rappel
// habituel prend le relais), pas encore rappelé pour cette heure-là
export function hourReminderDue(start: Date | null, remindedStart: Date | null, now: number): boolean {
  if (!start) return false;
  const left = start.getTime() - now;
  return left > PROGRAM_REMINDER_MS && left <= PROGRAM_HOUR_REMINDER_MS && remindedStart?.getTime() !== start.getTime();
}

export async function orderedItems(planId: string) {
  return prisma.planProgramItem.findMany({
    where: { planId },
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    include: { assignees: { include: { user: { select: { id: true, pseudo: true, firstName: true } } } } },
  });
}

// « Je passe », exclusion, départ du Cercle : la personne n'est plus responsable des moments du Plan
export async function removeFromProgram(planId: string, userId: string) {
  await prisma.planProgramAssignee.deleteMany({ where: { planId, userId } });
}

export async function removeFromProgramInCircle(circleId: string, userId: string) {
  await prisma.planProgramAssignee.deleteMany({ where: { userId, item: { plan: { circleId } } } });
}

// Toutes les 5 minutes (tâches régulières) : Plans du jour avec un déroulé
export async function sendProgramReminders(io: any) {
  try {
    const now = Date.now();
    const plans = await prisma.plan.findMany({
      where: { archived: false, enabledFeatures: { has: PROGRAM_FEATURE }, eventDate: { gt: new Date(now - 2 * 864e5), lt: new Date(now + 864e5) }, programItems: { some: {} } },
      select: { id: true, title: true, circleId: true, eventDate: true },
    });
    for (const plan of plans) {
      const items = scheduleItems(await orderedItems(plan.id), plan.eventDate);
      for (const item of items) {
        if (!reminderDueFor(item, now) || item.assignees.length === 0) continue;
        // Réservation : un seul envoi par heure de début, même si deux serveurs tournent
        const claimed = await prisma.planProgramItem.updateMany({ where: { id: item.id, remindedStart: item.remindedStart }, data: { remindedStart: item.start } });
        if (!claimed.count) continue;
        for (const a of item.assignees) {
          notifyUser(io, a.userId, { type: 'plan_activity', planId: plan.id, planTitle: plan.title, circleId: plan.circleId, tab: PROGRAM_FEATURE, preview: reminderText(item.title, item.start!, now) });
        }
      }
      // Une heure avant : un message par personne, avec ses autres moments des 3 heures suivantes
      const byUser = new Map<string, typeof items>();
      for (const item of items) for (const a of item.assignees) {
        if (!byUser.has(a.userId)) byUser.set(a.userId, []);
        byUser.get(a.userId)!.push(item);
      }
      for (const [userId, mine] of byUser) {
        const rowOf = (item: (typeof items)[number]) => item.assignees.find(a => a.userId === userId)!;
        if (!mine.some(i => hourReminderDue(i.start, rowOf(i).hourRemindedStart, now))) continue;
        const upcoming = mine
          .filter(i => i.start && i.start.getTime() > now && i.start.getTime() - now <= PROGRAM_HOUR_GROUP_MS && rowOf(i).hourRemindedStart?.getTime() !== i.start.getTime())
          .sort((a, b) => a.start!.getTime() - b.start!.getTime());
        const claimed: typeof upcoming = [];
        for (const i of upcoming) {
          const r = await prisma.planProgramAssignee.updateMany({ where: { itemId: i.id, userId, hourRemindedStart: rowOf(i).hourRemindedStart }, data: { hourRemindedStart: i.start } });
          if (r.count) claimed.push(i);
        }
        if (!claimed.length) continue;
        notifyUser(io, userId, {
          type: 'plan_activity', planId: plan.id, planTitle: plan.title, circleId: plan.circleId, tab: PROGRAM_FEATURE,
          preview: hourReminderText(claimed.map(i => ({ title: i.title, start: i.start! })), now),
        });
      }
    }
  } catch (e) {
    console.error('[program reminders]', e);
  }
}

type Scheduled = Awaited<ReturnType<typeof orderedItems>>[number] & Timed;

/** Heures calculées de tous les moments d'un Plan */
export async function scheduledItems(planId: string, planStart: Date | null): Promise<Scheduled[]> {
  return scheduleItems(await orderedItems(planId), planStart);
}

// Après une écriture sur un moment (2026-12-03, comme le Planning) : les personnes à qui on vient de le confier sont
// prévenues ; pour les moments `touched` (celui qu'on a modifié ou décalé), ses autres responsables apprennent la
// nouvelle heure ou le nouveau lieu. Un moment décalé par contrecoup (retard d'un moment précédent) ne prévient
// personne : le rappel de 10 minutes suit déjà la nouvelle heure. Jamais à l'auteur.
export function notifyProgramChanges(
  io: any, plan: { id: string; title: string; circleId: string }, before: Scheduled[], after: Scheduled[], touched: string[],
  actor: { id: string; pseudo: string },
) {
  const send = (userId: string, preview: string) => {
    if (userId === actor.id) return;
    notifyUser(io, userId, { type: 'plan_activity', planId: plan.id, planTitle: plan.title, circleId: plan.circleId, tab: PROGRAM_FEATURE, preview, from: actor.pseudo, actorId: actor.id });
  };
  for (const item of after) {
    const old = before.find(b => b.id === item.id);
    const had = new Set(old?.assignees.map(a => a.userId) ?? []);
    const slot = slotText(item.start, item.end);
    for (const a of item.assignees) {
      if (!had.has(a.userId)) {
        send(a.userId, slot ? `📋 @${actor.pseudo} t’a confié « ${item.title} » (${slot})` : `📋 @${actor.pseudo} t’a confié « ${item.title} » dans le déroulé`);
      } else if (old && touched.includes(item.id)) {
        if (item.start && old.start?.getTime() !== item.start.getTime()) send(a.userId, `🕒 « ${item.title} » : nouvel horaire, ${slot}`);
        else if (item.place && item.place !== old.place) send(a.userId, `📍 « ${item.title} » : nouveau lieu, ${item.place}`);
      }
    }
  }
}
