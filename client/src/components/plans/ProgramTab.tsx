import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, CalendarPlus, Check, Clock, PartyPopper, Columns2, Copy, FileDown, HandHeart, MapPin, Pencil, Pin, Plus, Timer, Trash2, Wrench } from 'lucide-react';
import { Plan, ProgramItem, VolunteerShift } from '../../types';
import api from '../../services/api';
import { displayName } from '../../lib/names';
import { hasFeature } from '../../lib/settings';
import { saveFile } from '../../lib/saveFile';
import { addProgramToCalendar } from '../../lib/calendar';
import { useResync } from '../../hooks/useResync';
import { Modal } from '../ui/Modal';
import { ShiftForm } from './VolunteersTab';
import { intlLocale, t } from '../../i18n';

// Déroulé d'un Plan (fonction « deroule ») : les moments de l'événement dans l'ordre, chacun avec sa durée ; les
// heures sont calculées par le serveur (routes/program.ts). Le soir même : moment en cours mis en évidence,
// « +15 min ». Copier le programme (heures et titres) et feuille de route PDF.

type Person = { id: string; pseudo: string; firstName?: string | null };
type Data = { items: ProgramItem[]; people: Person[]; canManage: boolean };

const timeFmt = new Intl.DateTimeFormat(intlLocale(), { hour: '2-digit', minute: '2-digit' });
const dayFmt = new Intl.DateTimeFormat(intlLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
const hm = (iso: string | null) => (iso ? timeFmt.format(new Date(iso)) : '—');
const personName = (p: Person) => displayName(p) || `@${p.pseudo}`;
const pad = (n: number) => String(n).padStart(2, '0');

export function ProgramTab({ plan, userId, embedded }: { plan: Plan; userId: string; embedded?: boolean }) {
  const [data, setData] = useState<Data | null>(null);
  const [shifts, setShifts] = useState<VolunteerShift[]>([]);
  const [canShifts, setCanShifts] = useState(false);
  const [shiftFrom, setShiftFrom] = useState<ProgramItem | null>(null);
  const [form, setForm] = useState<{ item?: ProgramItem; afterId?: string } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(Date.now());
  // « Mes moments » (2026-12-03) : seulement les moments confiés à la personne
  // Filtre : tout, mes moments, programme des invités ou préparation (2026-12-03)
  const [filter, setFilter] = useState<'all' | 'mine' | 'guests' | 'team'>('all');

  async function load() {
    try {
      setData((await api.get(`/plans/${plan.id}/program`)).data);
      if (hasFeature(plan, 'benevoles')) {
        const r = (await api.get(`/plans/${plan.id}/shifts`)).data;
        setShifts(r.shifts ?? []);
        setCanShifts(!!r.canManage);
      }
    } catch {
      setData(d => d ?? { items: [], people: [], canManage: false });
    }
  }
  useEffect(() => { load(); }, [plan]);
  useResync(load);
  // Le moment en cours change avec l'heure
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(id); }, []);

  async function run(action: () => Promise<unknown>) {
    setError('');
    try {
      await action();
      await load();
      return true;
    } catch (err: any) {
      setError(err.response?.data?.error || t('common.retryError'));
      await load();
      return false;
    }
  }

  const live = useMemo(() => {
    if (!data) return null;
    const timed = data.items.filter(i => i.start && i.end);
    const current = timed.find(i => +new Date(i.start!) <= now && now < +new Date(i.end!));
    const next = timed.find(i => +new Date(i.start!) > now);
    return { current, next };
  }, [data, now]);

  if (!data || !live) return <div className="flex-1 bg-slate-50" />;
  const { items, people, canManage } = data;
  const first = items.find(i => i.start);
  const last = [...items].reverse().find(i => i.end);
  // Pendant l'événement, ou dans l'heure qui précède
  const soon = !live.current && live.next && +new Date(live.next.start!) - now < 60 * 60e3 && (!first || +new Date(first.start!) - now < 60 * 60e3);

  // Postes du Planning qui chevauchent un moment
  // « Créer un poste » : le moment devient un poste du Planning (nom, horaire, une place par responsable, lieu et
  // matériel en remarque) ; déjà fait quand un poste du même nom commence à la même heure
  const shiftMade = (i: ProgramItem) => shifts.some(s => s.title.trim().toLowerCase() === i.title.trim().toLowerCase() && (s.startsAt ?? null) === (i.start ?? null));
  const shiftDraft = (i: ProgramItem) => ({
    title: i.title.slice(0, 100), needed: Math.max(1, i.assignees.length), startsAt: i.start, endsAt: i.end,
    note: [i.place, i.tech].filter(Boolean).join(' · ').replace(/\s*\n\s*/g, ', ').slice(0, 300) || null,
  });
  const shiftsFor = (i: ProgramItem) => {
    if (!i.start || !i.end) return [];
    const a = +new Date(i.start), b = +new Date(i.end);
    return shifts.filter(s => s.needed > 0 && s.startsAt && s.signups.length > 0 && +new Date(s.startsAt) < b && (s.endsAt ? +new Date(s.endsAt) : +new Date(s.startsAt)) > a);
  };

  // Frise : un moment en parallèle rejoint le moment en séquence qui le précède (affichés ensemble)
  // (simple calcul, pas de hook : on est après le return anticipé du chargement)
  // « Mes moments » : une simple liste, chaque moment seul
  const mine = items.filter(i => i.assignees.some(a => a.userId === userId));
  const isTeam = (i: ProgramItem) => i.audience === 'team';
  const anyTeam = items.some(isTeam);
  const shown = filter === 'mine' ? mine : filter === 'guests' ? items.filter(i => !isTeam(i)) : filter === 'team' ? items.filter(isTeam) : items;
  const flat = filter !== 'all';
  const groups: { main: ProgramItem; side: ProgramItem[] }[] = [];
  for (const i of shown) {
    if (i.parallel && groups.length && !flat) groups[groups.length - 1].side.push(i);
    else groups.push({ main: i, side: [] });
  }
  const cardFor = (i: ProgramItem, side = false) => {
    const k = items.indexOf(i);
    const current = live.current?.id === i.id;
    const past = !!i.end && +new Date(i.end) <= now && !current;
    const open = openId === i.id;
    const team = shiftsFor(i);
    return (
          <div key={i.id} className={`min-w-0 rounded-xl border shadow-sm ${side ? 'border-l-4 border-l-sky-400' : ''} ${past && !open ? 'opacity-55' : ''} ${current ? 'bg-white border-indigo-300 ring-1 ring-indigo-200' : isTeam(i) ? 'bg-slate-100 border-slate-300' : side ? 'bg-sky-50/40 border-sky-200' : 'bg-white border-slate-200'}`}>
            <button onClick={() => setOpenId(open ? null : i.id)} className="w-full text-left p-3">
              {side && (
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-sky-700 mb-1">
                  <Columns2 size={12} />{t('program.together')} · {hm(i.start)}{i.end ? ` – ${hm(i.end)}` : ''}
                </p>
              )}
              <div className="flex items-start gap-2">
                <p className={`flex-1 min-w-0 text-sm font-semibold break-words ${isTeam(i) ? 'text-slate-600' : 'text-slate-800'}`}>{i.title}</p>
                {current && <span className="flex-shrink-0 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-indigo-600 text-white">{t('program.now')}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                {anyTeam && (isTeam(i)
                  ? <span className="flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-600 text-white"><Wrench size={10} />{t('program.team')}</span>
                  : <span className="flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700"><PartyPopper size={10} />{t('program.guests')}</span>)}
                <span className="flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600"><Clock size={10} />{t('program.minutes', { count: i.durationMin })}</span>
                {i.fixedStart && <span className="flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800"><Pin size={10} />{t('program.fixed')}</span>}
                {i.parallel && !side && <span className="flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-800"><Columns2 size={10} />{t('program.parallel')}</span>}
                {i.place && <span className="flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700"><MapPin size={10} />{i.place}</span>}
                {i.assignees.map(a => (
                  <span key={a.userId} className={`text-[11px] px-1.5 py-0.5 rounded-full ${a.userId === userId ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>{personName(a.user)}</span>
                ))}
              </div>
              {i.tech && <p className="flex items-start gap-1.5 text-xs text-slate-600 mt-1.5"><Wrench size={12} className="flex-shrink-0 mt-0.5 text-slate-400" /><span className="whitespace-pre-wrap break-words">{i.tech}</span></p>}
              {i.note && <p className="text-xs text-slate-500 mt-1 whitespace-pre-wrap break-words">{i.note}</p>}
              {team.length > 0 && (
                <div className="mt-1.5 space-y-0.5">
                  {team.map(s => (
                    <p key={s.id} className="flex items-start gap-1.5 text-xs text-emerald-700"><HandHeart size={12} className="flex-shrink-0 mt-0.5" />
                      <span><span className="font-semibold">{s.title}</span> : {s.signups.map(x => displayName(x.user) || `@${x.user.pseudo}`).join(', ')}</span></p>
                  ))}
                </div>
              )}
            </button>
            {open && (
              <div className="flex flex-wrap items-center gap-1.5 px-3 pb-3 pt-2 border-t border-slate-100">
                <button disabled={k === 0} onClick={() => run(() => api.post(`/plans/program/${i.id}/move`, { dir: 'up' }))} title={t('program.moveUp')} aria-label={t('program.moveUp')}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"><ArrowUp size={14} /></button>
                <button disabled={k === items.length - 1} onClick={() => run(() => api.post(`/plans/program/${i.id}/move`, { dir: 'down' }))} title={t('program.moveDown')} aria-label={t('program.moveDown')}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"><ArrowDown size={14} /></button>
                {i.start && (
                  <button onClick={() => run(() => api.post(`/plans/program/${i.id}/delay`, { minutes: 15, mode: current ? 'extend' : 'shift' }))}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100">
                    <Timer size={13} />{current ? t('program.extend') : t('program.shift')}
                  </button>
                )}
                <button onClick={() => setForm({ afterId: i.id })} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100">
                  <Plus size={13} />{t('program.addAfter')}
                </button>
                {canShifts && (shiftMade(i) ? (
                  <span className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700"><Check size={13} />{t('program.shiftMade')}</span>
                ) : (
                  <button onClick={() => setShiftFrom(i)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100">
                    <HandHeart size={13} />{t('program.toShift')}
                  </button>
                ))}
                <span className="flex-1" />
                <button onClick={() => addProgramToCalendar(i, plan).catch(() => setError(t('common.retryError')))} title={t('program.calendar')} aria-label={t('program.calendar')}
                  className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"><CalendarPlus size={15} /></button>
                <button onClick={() => setForm({ item: i })} title={t('program.edit')} aria-label={t('program.edit')} className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"><Pencil size={15} /></button>
                {(i.createdById === userId || canManage) && (
                  <button onClick={() => { if (confirm(t('program.deleteConfirm', { title: i.title }))) run(() => api.delete(`/plans/program/${i.id}`)); }} title={t('program.delete')} aria-label={t('program.delete')}
                    className="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50"><Trash2 size={15} /></button>
                )}
              </div>
            )}
          </div>
    );
  };


  async function copyProgram() {
    const day = first?.start ? dayFmt.format(new Date(first.start)) : '';
    // Pour l'annonce aux invités : sans les moments de préparation
    const lines = items.filter(i => !isTeam(i)).map(i => `${i.start ? hm(i.start) : '—'}  ${i.title}`);
    const txt = [plan.title, day, '', ...lines].filter((l, k) => k === 2 || l).join('\n');
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function downloadPdf() {
    try {
      const res = await api.get(`/plans/${plan.id}/program/pdf`, { responseType: 'blob' });
      const name = `${plan.title.replace(/[/\\:*?"<>|]/g, '_').slice(0, 80)} - ${t('program.pdfFile')}.pdf`;
      await saveFile(res.data, name, t('program.pdfTitle', { title: plan.title }));
    } catch {
      setError(t('common.retryError'));
    }
  }

  async function addStarter() {
    for (const entry of t('program.starterList').split(';')) {
      const [title, minutes] = entry.split('|');
      if (!(await run(() => api.post(`/plans/${plan.id}/program`, { title, durationMin: Number(minutes) })))) break;
    }
  }

  return (
    <div className={embedded ? 'space-y-4' : 'flex-1 overflow-y-auto px-4 sm:px-6 py-5 bg-slate-50 space-y-4 short:flex-none short:overflow-visible'}>
      {/* En ce moment (le soir même) */}
      {(live.current || soon) && (
        <div className="p-3.5 rounded-xl bg-indigo-600 text-white shadow-md">
          {live.current ? (
            <>
              <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">{t('program.now')}</p>
              <div className="flex items-start gap-2 mt-0.5">
                <p className="flex-1 min-w-0 text-lg font-bold leading-tight break-words">{live.current.title}</p>
                <button onClick={() => run(() => api.post(`/plans/program/${live.current!.id}/delay`, { minutes: 15, mode: 'extend' }))} title={t('program.extendHint')}
                  className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-indigo-700 text-sm font-bold hover:bg-indigo-50"><Timer size={15} />{t('program.extend')}</button>
              </div>
              <p className="text-sm opacity-90 mt-0.5">{t('program.until', { time: hm(live.current.end) })}</p>
              {live.next && <p className="text-sm mt-2 pt-2 border-t border-white/25">{t('program.next', { title: live.next.title, time: hm(live.next.start) })}</p>}
            </>
          ) : (
            <p className="text-sm font-semibold">{t('program.startsIn', { minutes: Math.max(1, Math.round((+new Date(live.next!.start!) - now) / 60000)), title: live.next!.title })}</p>
          )}
        </div>
      )}

      {items.length > 0 && (
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-sm space-y-2.5">
          <p className="text-sm font-semibold text-slate-800">
            {first && last ? t('program.summary', { count: items.length, start: hm(first.start), end: hm(last.end) }) : t('program.noStart')}
          </p>
          <div className="flex flex-wrap gap-2">
            <button onClick={copyProgram} title={t('program.copyHint')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50">
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}{copied ? t('program.copied') : t('program.copy')}
            </button>
            <button onClick={downloadPdf} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50">
              <FileDown size={14} />{t('program.pdf')}
            </button>
          </div>
          {copied && <p className="text-[11px] text-slate-500">{t('program.copyHint')}</p>}
        </div>
      )}

      <button onClick={() => setForm({})}
        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold shadow-sm hover:bg-indigo-700 transition-colors">
        <Plus size={16} />{t('program.add')}
      </button>

      {error && <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

      {items.length === 0 && (
        <div className="text-center px-4 py-6 space-y-3">
          <p className="font-semibold text-slate-700">{t('program.emptyTitle')}</p>
          <p className="text-sm text-slate-500">{t('program.emptyText')}</p>
          <button onClick={addStarter} className="px-4 py-2 rounded-xl bg-white border border-indigo-200 text-indigo-700 text-sm font-semibold hover:bg-indigo-50">{t('program.starter')}</button>
          <p className="text-xs text-slate-400">{t('program.starterList').split(';').map(e => e.split('|')[0]).join(' · ')}</p>
        </div>
      )}

      {(mine.length > 0 || anyTeam) && (
        <div className="flex flex-wrap gap-1.5">
          {([
            { v: 'all', l: t('program.all') },
            ...(mine.length ? [{ v: 'mine', l: t('program.mine', { count: mine.length }) }] : []),
            ...(anyTeam ? [{ v: 'guests', l: t('program.guestsFilter') }, { v: 'team', l: t('program.teamFilter') }] : []),
          ] as { v: typeof filter; l: string }[]).map(o => (
            <button key={o.v} onClick={() => setFilter(o.v)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${filter === o.v ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'}`}>{o.l}</button>
          ))}
        </div>
      )}

      {/* Frise : l'heure à gauche, le moment à droite */}
      <ol className="relative">
        {groups.map((g, gk) => {
          const i = g.main;
          const current = live.current?.id === i.id;
          const past = !!i.end && +new Date(i.end) <= now && !current;
          return (
            <li key={i.id} className="relative flex gap-3 pb-3">
              <div className={`w-14 flex-shrink-0 text-right pt-2.5 ${past ? 'opacity-55' : ''}`}>
                <p className={`text-sm font-bold tabular-nums ${current ? 'text-indigo-600' : 'text-slate-800'}`}>{hm(i.start)}</p>
                {i.end && <p className="text-[11px] text-slate-400 tabular-nums">{hm(i.end)}</p>}
              </div>
              <div className="relative flex flex-col items-center pt-3.5">
                <span className={`w-3 h-3 rounded-full border-2 ${current ? 'bg-indigo-600 border-indigo-600 ring-4 ring-indigo-100' : past ? 'bg-slate-300 border-slate-300' : isTeam(i) ? 'bg-slate-200 border-slate-400' : 'bg-indigo-500 border-indigo-500'}`} />
                {gk < groups.length - 1 && <span className="flex-1 w-0.5 bg-slate-200 mt-1" />}
              </div>
              <div className="flex-1 min-w-0">
                {g.side.length === 0 ? cardFor(i) : (
                  // En parallèle (2026-12-02, demande de l'utilisateur : « on dirait que c'est en séquence ») : côte à côte sur grand écran,
                  // décalé avec un trait bleu sur téléphone
                  <div className="grid gap-2 lg:grid-cols-2 items-start">
                    {cardFor(i)}
                    <div className="space-y-2 ml-4 pl-3 border-l-2 border-sky-300 lg:ml-0 lg:pl-0 lg:border-l-0">{g.side.map(x => cardFor(x, true))}</div>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {shiftFrom && (
        <Modal title={t('program.toShiftTitle')} onClose={() => setShiftFrom(null)}>
          <p className="text-xs text-slate-500 mb-3">{t('program.toShiftHint')}</p>
          <ShiftForm plan={plan} initial={shiftDraft(shiftFrom)} onCancel={() => setShiftFrom(null)}
            onSubmit={async body => { if (await run(() => api.post(`/plans/${plan.id}/shifts`, body))) setShiftFrom(null); }} />
        </Modal>
      )}

      {form && (
        <ProgramForm plan={plan} item={form.item} people={people} onCancel={() => setForm(null)}
          onSubmit={async body => {
            const ok = await run(() => form.item ? api.put(`/plans/program/${form.item.id}`, body) : api.post(`/plans/${plan.id}/program`, { ...body, afterId: form.afterId }));
            if (ok) setForm(null);
          }} />
      )}
    </div>
  );
}

const DURATIONS = [5, 10, 15, 30, 45, 60, 90, 120];
const AUDIENCE_KEY = 'evly_program_audience';

function ProgramForm({ plan, item, people, onSubmit, onCancel }: {
  plan: Plan; item?: ProgramItem; people: Person[]; onSubmit: (body: object) => Promise<void>; onCancel: () => void;
}) {
  const [title, setTitle] = useState(item?.title ?? '');
  const [duration, setDuration] = useState(String(item?.durationMin ?? 30));
  const [fixed, setFixed] = useState(!!item?.fixedStart);
  // En parallèle : en même temps que les autres, sans décaler la suite (seulement à une heure précise)
  const [parallel, setParallel] = useState(!!item?.parallel);
  // Pour qui (2026-12-03) : un nouveau moment reprend le dernier choix (on saisit souvent la préparation d'affilée)
  const [audience, setAudience] = useState<'guests' | 'team'>(item ? (item.audience ?? 'guests') : (localStorage.getItem(AUDIENCE_KEY) === 'team' ? 'team' : 'guests'));
  const initial = item?.fixedStart ?? item?.start ?? plan.eventDate;
  const [time, setTime] = useState(initial ? (() => { const d = new Date(initial); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; })() : '19:00');
  const [place, setPlace] = useState(item?.place ?? '');
  const [assignees, setAssignees] = useState<string[]>(item?.assignees.map(a => a.userId) ?? []);
  const [tech, setTech] = useState(item?.tech ?? '');
  const [note, setNote] = useState(item?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);
  const input = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white min-w-0';

  // Heure fixe : le jour du Plan ; une heure très en avance sur le début (après minuit) passe au lendemain
  function fixedIso() {
    const base = plan.eventDate ? new Date(plan.eventDate) : new Date();
    const [h, m] = time.split(':').map(Number);
    const d = new Date(base); d.setHours(h, m, 0, 0);
    if (plan.eventDate && d.getTime() < base.getTime() - 6 * 3600e3) d.setDate(d.getDate() + 1);
    return d.toISOString();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setMissing(true); return; }
    setBusy(true);
    try { localStorage.setItem(AUDIENCE_KEY, audience); } catch { /* stockage indisponible */ }
    await onSubmit({ title, durationMin: Math.max(0, Math.round(Number(duration) || 0)), fixedStart: fixed ? fixedIso() : null, parallel: fixed && parallel, audience, place, tech, note, assigneeIds: assignees });
    setBusy(false);
  }

  return (
    <Modal title={item ? t('program.form.editTitle') : t('program.form.newTitle')} onClose={onCancel}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">{t('program.form.title')}</label>
          <input autoFocus value={title} maxLength={120} onChange={e => { setTitle(e.target.value); setMissing(false); }} placeholder={t('program.form.titlePlaceholder')} className={input} />
          {missing && <p className="text-xs text-red-500 mt-1">{t('program.form.titleRequired')}</p>}
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">{t('program.form.audience')}</label>
          <div className="grid grid-cols-2 gap-1.5">
            {([['guests', PartyPopper, 'audienceGuests', 'audienceGuestsHint'], ['team', Wrench, 'audienceTeam', 'audienceTeamHint']] as const).map(([v, Icon, k, h]) => (
              <button type="button" key={v} onClick={() => setAudience(v)} aria-pressed={audience === v}
                className={`text-left p-2.5 rounded-xl border-2 ${audience === v ? (v === 'team' ? 'border-slate-500 bg-slate-100' : 'border-indigo-500 bg-indigo-50') : 'border-slate-200 bg-white hover:border-indigo-200'}`}>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-800"><Icon size={14} />{t(`program.form.${k}`)}</span>
                <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug">{t(`program.form.${h}`)}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">{t('program.form.duration')}</label>
          <div className="flex flex-wrap items-center gap-1.5">
            <input type="number" min={0} max={1440} value={duration} onChange={e => setDuration(e.target.value)} className={`w-20 ${input}`} />
            {DURATIONS.map(d => (
              <button type="button" key={d} onClick={() => setDuration(String(d))}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border ${duration === String(d) ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{d}</button>
            ))}
          </div>
        </div>
        {/* Quand ? (2026-12-02) : à la suite du moment précédent, ou à une heure précise — en séquence ou en parallèle */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">{t('program.form.when')}</label>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
            {([[false, 'whenAfter'], [true, 'whenAt']] as const).map(([v, k]) => (
              <button type="button" key={k} onClick={() => setFixed(v)} aria-pressed={fixed === v}
                className={`py-2 rounded-lg text-sm ${fixed === v ? 'bg-white text-indigo-700 font-semibold shadow-sm' : 'text-slate-600'}`}>{t(`program.form.${k}`)}</button>
            ))}
          </div>
          {!fixed && <p className="text-[11px] text-slate-400 mt-1">{t('program.form.whenAfterHint')}</p>}
          {fixed && (
            <div className="mt-2 space-y-2">
              <div className="flex items-center gap-2">
                <Clock size={15} className="text-slate-400" />
                <input type="time" value={time} onChange={e => setTime(e.target.value)} className="px-2 py-1.5 rounded-lg border border-slate-300 text-sm" />
              </div>
              <p className="text-xs font-semibold text-slate-600">{t('program.form.flow')}</p>
              <div className="grid sm:grid-cols-2 gap-1.5">
                {([[false, 'sequence', 'sequenceHint'], [true, 'parallelOpt', 'parallelHint']] as const).map(([v, k, h]) => (
                  <button type="button" key={k} onClick={() => setParallel(v)} aria-pressed={parallel === v}
                    className={`text-left p-2.5 rounded-xl border-2 ${parallel === v ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-white hover:border-indigo-200'}`}>
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">{v ? <Columns2 size={14} /> : <ArrowDown size={14} />}{t(`program.form.${k}`)}</span>
                    <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug">{t(`program.form.${h}`)}</span>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400">{t('program.form.placedHint')}</p>
            </div>
          )}
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">{t('program.form.place')}</label>
          <input value={place} maxLength={100} onChange={e => setPlace(e.target.value)} placeholder={t('program.form.placePlaceholder')} className={input} />
        </div>
        {people.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t('program.form.assignees')}</label>
            <div className="flex flex-wrap gap-1.5">
              {people.map(p => (
                <button type="button" key={p.id} aria-pressed={assignees.includes(p.id)}
                  onClick={() => setAssignees(a => a.includes(p.id) ? a.filter(x => x !== p.id) : [...a, p.id])}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${assignees.includes(p.id) ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                  {personName(p)}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">{t('program.form.assigneesHint')}</p>
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">{t('program.form.tech')}</label>
          <textarea rows={2} value={tech} maxLength={1000} onChange={e => setTech(e.target.value)} placeholder={t('program.form.techPlaceholder')} className={`${input} resize-none`} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">{t('program.form.note')}</label>
          <textarea rows={2} value={note} maxLength={1000} onChange={e => setNote(e.target.value)} placeholder={t('program.form.notePlaceholder')} className={`${input} resize-none`} />
        </div>
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onCancel} className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg text-sm hover:bg-slate-300">{t('common.cancel')}</button>
          <button type="submit" disabled={busy} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50">
            {item ? t('program.form.save') : t('program.form.create')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
