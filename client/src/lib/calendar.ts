import { Capacitor } from '@capacitor/core';
import { stripFormatting } from './richText';
import api from '../services/api';
import { saveFile } from './saveFile';
import { publicOrigin } from './siteUrl';

// « Agenda » d'un Plan.
// - Apps Android / iPhone : ouvre directement l'écran « Nouvel événement » de l'agenda du téléphone,
//   déjà rempli (aucune autorisation demandée : on n'écrit pas nous-mêmes dans l'agenda).
// - Site, ou si l'agenda ne s'ouvre pas : fichier .ics (téléchargé, ou menu de partage dans les apps).
// Mêmes heures que le .ics du serveur (lib/ical.ts) : fin du Plan, ou 2 h après le début.
type CalendarPlan = { id: string; title: string; description?: string | null; location?: string | null; eventDate?: string | null; endDate: string };

export async function addPlanToCalendar(plan: CalendarPlan): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      const { CapacitorCalendar } = await import('@ebarooni/capacitor-calendar');
      const end = new Date(plan.endDate).getTime();
      const start = plan.eventDate ? new Date(plan.eventDate).getTime() : end;
      const link = `${publicOrigin()}/dashboard?planId=${plan.id}`;
      await CapacitorCalendar.createEventWithPrompt({
        title: plan.title,
        location: plan.location ?? undefined,
        startDate: start,
        endDate: end > start ? end : start + 2 * 60 * 60 * 1000,
        isAllDay: !plan.eventDate,
        description: [plan.description?.trim() && stripFormatting(plan.description.trim()), link].filter(Boolean).join('\n\n'),
        url: link,
      });
      return;
    } catch (e) {
      console.warn('[agenda] écran natif indisponible, fichier .ics', e);
    }
  }
  const res = await api.get(`/plans/${plan.id}/ical`, { responseType: 'blob' });
  await saveFile(res.data, `${plan.title.replace(/[^a-z0-9]/gi, '_')}.ics`, plan.title);
}

// « Ajouter à mon agenda » d'un poste du planning : horaire du poste (sinon celui du Plan), lieu du Plan, lien vers le
// planning. Même fonctionnement que pour un Plan ; .ics du serveur : GET /plans/shifts/:id/ical (lib/ical.ts shiftEventTimes).
type CalendarShift = { id: string; title: string; note?: string | null; startsAt?: string | null; endsAt?: string | null };

export async function addShiftToCalendar(shift: CalendarShift, plan: CalendarPlan): Promise<void> {
  return addSlotToCalendar(shift, plan, 'benevoles', `/plans/shifts/${shift.id}/ical`, plan.location ?? undefined);
}

// « Ajouter à mon agenda » d'un moment du Déroulé (2026-12-03) : ses heures calculées, son lieu (sinon celui du Plan)
export async function addProgramToCalendar(item: { id: string; title: string; note?: string | null; start?: string | null; end?: string | null; place?: string | null }, plan: CalendarPlan): Promise<void> {
  return addSlotToCalendar({ id: item.id, title: item.title, note: item.note, startsAt: item.start, endsAt: item.end }, plan, 'deroule',
    `/plans/program/${item.id}/ical`, item.place || plan.location || undefined);
}

async function addSlotToCalendar(shift: CalendarShift, plan: CalendarPlan, tab: string, icsPath: string, location: string | undefined): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      const { CapacitorCalendar } = await import('@ebarooni/capacitor-calendar');
      const planEnd = new Date(plan.endDate).getTime();
      const start = shift.startsAt ? new Date(shift.startsAt).getTime() : plan.eventDate ? new Date(plan.eventDate).getTime() : planEnd;
      const end = shift.startsAt
        ? (shift.endsAt && new Date(shift.endsAt).getTime() > start ? new Date(shift.endsAt).getTime() : start + 2 * 60 * 60 * 1000)
        : (planEnd > start ? planEnd : start + 2 * 60 * 60 * 1000);
      const link = `${publicOrigin()}/dashboard?planId=${plan.id}&tab=${tab}`;
      await CapacitorCalendar.createEventWithPrompt({
        title: `${shift.title} – ${plan.title}`,
        location,
        startDate: start,
        endDate: end,
        isAllDay: !shift.startsAt && !plan.eventDate,
        description: [shift.note?.trim(), link].filter(Boolean).join('\n\n'),
        url: link,
      });
      return;
    } catch (e) {
      console.warn('[agenda] écran natif indisponible, fichier .ics', e);
    }
  }
  const res = await api.get(icsPath, { responseType: 'blob' });
  await saveFile(res.data, `${shift.title.replace(/[^a-z0-9]/gi, '_')}.ics`, shift.title);
}
