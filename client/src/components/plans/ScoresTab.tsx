import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Flag, Minus, Plus, RotateCcw, Trash2, UserPlus, X } from 'lucide-react';
import { Plan } from '../../types';
import api from '../../services/api';
import { displayName } from '../../lib/names';
import { t } from '../../i18n';
import { Modal } from '../ui/Modal';
import { FullscreenButton, FullscreenFrame } from '../ui/FullscreenFrame';

// Compteur de points d'une soirée jeux (2026-12-01 ; serveur : routes/scores.ts, lib/scores.ts). Une partie par jeu, des joueurs
// (participants, équipes ou prénoms ajoutés à la main), deux façons de compter (manches ou + / −), le plus haut ou le plus bas
// gagne, un objectif qui termine la partie. Seul le marqueur saisit ; tout le monde suit en direct. Classement de la soirée.

type Player = { id: string; name: string; color: string; userId?: string | null };
type Entry = { id: string; at: string; points: Record<string, number> };
type Rank = { playerId: string; total: number; rank: number };
interface Game {
  id: string; name: string; mode: 'rounds' | 'counter'; direction: 'high' | 'low'; target: number | null;
  players: Player[]; entries: Entry[]; totals: Record<string, number>; ranking: Rank[];
  scorerId: string; isScorer: boolean; canManage: boolean; endedAt: string | null;
  scorer?: { id: string; pseudo: string; firstName?: string | null } | null;
}
type Evening = { key: string; name: string; points: number; wins: number; games: number; rank: number };
interface ScoresState { canManage: boolean; games: Game[]; evening: Evening[] }

// Modèles prêts : tout reste modifiable
type Template = { key: string; mode: 'rounds' | 'counter'; direction: 'high' | 'low'; target: number | null };
const TEMPLATES: Template[] = [
  { key: 'skyjo', mode: 'rounds', direction: 'low', target: 100 },
  { key: 'uno', mode: 'rounds', direction: 'high', target: 500 },
  { key: 'belote', mode: 'rounds', direction: 'high', target: 1000 },
  { key: 'yams', mode: 'rounds', direction: 'high', target: null },
  { key: 'sixQuiPrend', mode: 'rounds', direction: 'low', target: 66 },
  { key: 'rami', mode: 'rounds', direction: 'low', target: 100 },
  { key: 'petanque', mode: 'rounds', direction: 'high', target: 13 },
  { key: 'free', mode: 'rounds', direction: 'high', target: null },
  { key: 'counter', mode: 'counter', direction: 'high', target: null },
];
const MEDALS = ['🥇', '🥈', '🥉'];
const card = 'p-4 rounded-2xl bg-white border border-slate-200 shadow-sm';

export function ScoresTab({ plan, userId }: { plan: Plan; userId: string }) {
  const [s, setS] = useState<ScoresState | null>(null);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  async function load() {
    try { setS((await api.get(`/plans/${plan.id}/scores`)).data); }
    catch (err: any) { setError(err.response?.data?.error || t('games.loadError')); }
  }
  useEffect(() => { load(); }, [plan]);

  async function run(action: () => Promise<unknown>) {
    setError('');
    try { await action(); await load(); return true; }
    catch (err: any) { setError(err.response?.data?.error || t('common.retryError')); return false; }
  }

  if (!s) return <div className="flex-1 bg-slate-50 p-6 text-sm text-slate-400">{error}</div>;
  const playing = s.games.filter(g => !g.endedAt);
  const ended = s.games.filter(g => g.endedAt);

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 bg-slate-50 space-y-4 short:flex-none short:overflow-visible">
      <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white">
        <p className="text-lg font-bold">🎲 {t('games.scores.title')}</p>
        <p className="text-sm text-white/85 mt-1">{t('games.scores.intro')}</p>
        <button onClick={() => setCreating(true)} className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-emerald-800 text-sm font-semibold hover:bg-emerald-50">
          <Plus size={16} /> {t('games.scores.newGame')}
        </button>
      </div>

      {error && <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

      {s.evening.length > 0 && <EveningBoard rows={s.evening} />}

      {s.games.length === 0 && <p className="text-sm text-slate-500 text-center py-6">{t('games.scores.empty')}</p>}

      {playing.map(g => <GameCard key={g.id} g={g} plan={plan} userId={userId} run={run} defaultOpen />)}
      {ended.length > 0 && (
        <div className="space-y-3">
          <p className="px-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wide">{t('games.scores.endedGames', { count: ended.length })}</p>
          {ended.map(g => <GameCard key={g.id} g={g} plan={plan} userId={userId} run={run} defaultOpen={false} />)}
        </div>
      )}

      {creating && <NewGameModal plan={plan} onClose={() => setCreating(false)} run={run} />}
    </div>
  );
}

function EveningBoard({ rows }: { rows: Evening[] }) {
  return (
    <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-200">
      <p className="font-bold text-slate-900">🏆 {t('games.scores.evening')}</p>
      <p className="text-xs text-slate-500 mb-2">{t('games.scores.eveningHint')}</p>
      <ol className="space-y-1">
        {rows.map(r => (
          <li key={r.key} className="flex items-center gap-2 text-sm">
            <span className="w-6 text-center">{MEDALS[r.rank - 1] ?? r.rank}</span>
            <span className="flex-1 truncate font-medium text-slate-800">{r.name}</span>
            <span className="text-xs text-slate-500">{t('games.scores.wins', { count: r.wins })}</span>
            <span className="w-14 text-right font-bold text-slate-900">{t('games.scores.pts', { count: r.points })}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function statusLine(g: Game) {
  if (g.endedAt) return t('games.scores.ended');
  if (g.target == null) return g.direction === 'low' ? t('games.scores.lowWins') : t('games.scores.highWins');
  if (g.direction === 'low') return t('games.scores.limitLine', { target: g.target });
  const best = Math.max(0, ...Object.values(g.totals));
  return t('games.scores.targetLine', { target: g.target, left: Math.max(0, g.target - best) });
}

function GameCard({ g, plan, userId, run, defaultOpen }: { g: Game; plan: Plan; userId: string; run: (a: () => Promise<unknown>) => Promise<boolean>; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [full, setFull] = useState(false);
  const [menu, setMenu] = useState<null | 'player' | 'scorer'>(null);
  const name = useMemo(() => new Map(g.players.map(p => [p.id, p])), [g.players]);
  const winners = g.endedAt ? g.ranking.filter(r => r.rank === 1).map(r => name.get(r.playerId)?.name).filter(Boolean) : [];
  const base = `/plans/scores/${g.id}`;
  const bigger = full ? 'text-lg' : 'text-sm';

  return (
    <FullscreenFrame full={full} onClose={() => setFull(false)} title={g.name}>
      <div className={`${full ? 'p-4 sm:p-8 space-y-4 max-w-5xl mx-auto' : card + ' space-y-3'}`}>
        <div className="flex items-start gap-2">
          <button onClick={() => setOpen(o => !o)} className="flex-1 min-w-0 text-left">
            <p className={`font-bold text-slate-900 ${full ? 'text-3xl' : 'text-base'}`}>{g.name}</p>
            <p className="text-xs text-slate-500">{statusLine(g)} · {t('games.scores.scorer', { name: g.scorer ? displayName(g.scorer as any) : '?' })}</p>
          </button>
          {!full && <FullscreenButton onClick={() => { setOpen(true); setFull(true); }} />}
          {!full && <button onClick={() => setOpen(o => !o)} className="p-1.5 text-slate-400" aria-expanded={open}><ChevronDown size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} /></button>}
        </div>

        {winners.length > 0 && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-center">
            <p className="text-2xl">🏆</p>
            <p className={`font-bold text-slate-900 ${full ? 'text-2xl' : ''}`}>{t('games.scores.winner', { names: winners.join(' · ') })}</p>
          </div>
        )}

        {(open || full) && (
          <>
            {/* Classement en direct ; en compteur rapide, les boutons + / − du marqueur sur chaque ligne */}
            <ol className="space-y-1.5">
              {g.ranking.map(r => {
                const p = name.get(r.playerId)!;
                return (
                  <li key={r.playerId} className={`flex items-center gap-2 ${bigger}`}>
                    <span className="w-6 text-center">{g.endedAt && MEDALS[r.rank - 1] ? MEDALS[r.rank - 1] : r.rank}</span>
                    <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: p.color }} />
                    <span className={`flex-1 truncate ${p.userId === userId ? 'font-semibold text-indigo-700' : 'text-slate-800'}`}>{p.name}</span>
                    {g.mode === 'counter' && g.isScorer && !g.endedAt && (
                      <button onClick={() => run(() => api.post(`${base}/entries`, { points: { [p.id]: -1 } }))} className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center" aria-label={t('games.scores.minus')}><Minus size={15} /></button>
                    )}
                    <span className={`min-w-[3rem] text-right font-bold tabular-nums text-slate-900 ${full ? 'text-3xl' : 'text-lg'}`}>{r.total}</span>
                    {g.mode === 'counter' && g.isScorer && !g.endedAt && (
                      <button onClick={() => run(() => api.post(`${base}/entries`, { points: { [p.id]: 1 } }))} className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center" aria-label={t('games.scores.plus')}><Plus size={15} /></button>
                    )}
                  </li>
                );
              })}
            </ol>

            {g.mode === 'rounds' && <RoundsTable g={g} base={base} run={run} full={full} />}

            {g.isScorer && g.mode === 'counter' && g.entries.length > 0 && !g.endedAt && (
              <button onClick={() => run(() => api.delete(`${base}/entries/${g.entries[g.entries.length - 1].id}`))} className="text-xs text-slate-500 flex items-center gap-1 hover:text-slate-800"><RotateCcw size={13} /> {t('games.scores.undo')}</button>
            )}

            {!full && (
              <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100">
                {g.isScorer && (g.endedAt
                  ? <button onClick={() => run(() => api.post(`${base}/replay`))} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold flex items-center gap-1.5"><RotateCcw size={14} /> {t('games.scores.replay')}</button>
                  : <button onClick={() => { if (confirm(t('games.scores.endConfirm'))) run(() => api.post(`${base}/end`)); }} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-700 flex items-center gap-1.5"><Flag size={14} /> {t('games.scores.end')}</button>)}
                {g.isScorer && g.endedAt && <button onClick={() => run(() => api.post(`${base}/end`, { ended: false }))} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-700">{t('games.scores.resume')}</button>}
                {g.isScorer && !g.endedAt && <button onClick={() => setMenu('player')} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-700 flex items-center gap-1.5"><UserPlus size={14} /> {t('games.scores.addPlayer')}</button>}
                {g.canManage && <button onClick={() => setMenu('scorer')} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm text-slate-700">{t('games.scores.changeScorer')}</button>}
                {g.canManage && <button onClick={() => { if (confirm(t('games.scores.deleteConfirm'))) run(() => api.delete(base)); }} className="ml-auto p-1.5 rounded-lg text-red-500 hover:bg-red-50" aria-label={t('games.scores.delete')}><Trash2 size={16} /></button>}
              </div>
            )}
          </>
        )}
      </div>
      {menu === 'player' && <AddPlayerModal g={g} plan={plan} onClose={() => setMenu(null)} run={run} />}
      {menu === 'scorer' && <ScorerModal g={g} plan={plan} onClose={() => setMenu(null)} run={run} />}
    </FullscreenFrame>
  );
}

// Tableau des manches : une ligne par manche ; le marqueur ajoute, corrige ou annule
function RoundsTable({ g, base, run, full }: { g: Game; base: string; run: (a: () => Promise<unknown>) => Promise<boolean>; full: boolean }) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [edit, setEdit] = useState<Record<string, string>>({});
  const values = (d: Record<string, string>) => Object.fromEntries(Object.entries(d).filter(([, v]) => v.trim() !== '' && v !== '-').map(([k, v]) => [k, Number(v)]));
  const clean = (v: string) => v.replace(/[^\d-]/g, '').replace(/(?!^)-/g, '');
  const cell = `px-1 py-1.5 text-center tabular-nums ${full ? 'text-lg' : 'text-sm'}`;
  const input = 'w-full min-w-[3rem] text-center px-1 py-1 rounded-lg border border-slate-300 text-sm';

  return (
    <div className="overflow-x-auto -mx-1">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className="text-left text-xs font-medium text-slate-400 px-1">{t('games.scores.round')}</th>
            {g.players.map(p => <th key={p.id} className={`px-1 text-xs font-semibold ${full ? 'text-base' : ''}`} style={{ color: p.color }}>{p.name}</th>)}
            {g.isScorer && <th />}
          </tr>
        </thead>
        <tbody>
          {g.entries.map((e, i) => editing === e.id ? (
            <tr key={e.id} className="border-t border-slate-100 bg-slate-50">
              <td className={cell}>{i + 1}</td>
              {g.players.map(p => <td key={p.id} className="px-1 py-1"><input value={edit[p.id] ?? ''} onChange={ev => setEdit(d => ({ ...d, [p.id]: clean(ev.target.value) }))} inputMode="numeric" className={input} /></td>)}
              <td className="px-1 whitespace-nowrap">
                <button onClick={async () => { if (await run(() => api.put(`${base}/entries/${e.id}`, { points: values(edit) }))) setEditing(null); }} className="p-1 text-emerald-600" aria-label={t('common.save')}><Check size={16} /></button>
                <button onClick={async () => { if (confirm(t('games.scores.deleteRoundConfirm'))) { await run(() => api.delete(`${base}/entries/${e.id}`)); setEditing(null); } }} className="p-1 text-red-500" aria-label={t('games.scores.deleteRound')}><Trash2 size={15} /></button>
                <button onClick={() => setEditing(null)} className="p-1 text-slate-400" aria-label={t('common.cancel')}><X size={16} /></button>
              </td>
            </tr>
          ) : (
            <tr key={e.id} className="border-t border-slate-100">
              <td className={`${cell} text-slate-400`}>{i + 1}</td>
              {g.players.map(p => <td key={p.id} className={`${cell} text-slate-700`}>{e.points[p.id] ?? '–'}</td>)}
              {g.isScorer && <td className="px-1"><button onClick={() => { setEditing(e.id); setEdit(Object.fromEntries(Object.entries(e.points).map(([k, v]) => [k, String(v)]))); }} className="text-xs text-slate-400 hover:text-slate-700">{t('common.edit')}</button></td>}
            </tr>
          ))}
          <tr className="border-t-2 border-slate-300">
            <td className={`${cell} text-left font-semibold text-slate-500`}>{t('games.scores.total')}</td>
            {g.players.map(p => <td key={p.id} className={`${cell} font-bold text-slate-900`}>{g.totals[p.id] ?? 0}</td>)}
            {g.isScorer && <td />}
          </tr>
          {g.isScorer && !g.endedAt && (
            <tr>
              <td className="px-1 text-xs text-slate-400">{t('games.scores.newRound')}</td>
              {g.players.map(p => <td key={p.id} className="px-1 py-1.5"><input value={draft[p.id] ?? ''} onChange={ev => setDraft(d => ({ ...d, [p.id]: clean(ev.target.value) }))} inputMode="numeric" placeholder="0" className={input} /></td>)}
              <td className="px-1">
                <button disabled={!Object.keys(values(draft)).length}
                  onClick={async () => { if (await run(() => api.post(`${base}/entries`, { points: values(draft) }))) setDraft({}); }}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold disabled:opacity-40">{t('common.ok')}</button>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// Participants proposés comme joueurs : « Je suis in » et « Peut-être » (réponses sans compte comprises, en simple prénom)
function participants(plan: Plan) {
  return (plan.members ?? []).filter(m => m.rsvp !== 'out').map(m => ({
    name: m.user.firstName || m.user.pseudo, userId: (m.user as any).isLight ? null : m.userId,
  }));
}

function NewGameModal({ plan, onClose, run }: { plan: Plan; onClose: () => void; run: (a: () => Promise<unknown>) => Promise<boolean> }) {
  const [tpl, setTpl] = useState<Template>(TEMPLATES[0]);
  const [name, setName] = useState(t('games.scores.templates.skyjo'));
  const [mode, setMode] = useState(tpl.mode);
  const [direction, setDirection] = useState(tpl.direction);
  const [target, setTarget] = useState(tpl.target?.toString() ?? '');
  const people = participants(plan);
  const [picked, setPicked] = useState<Set<string>>(new Set(people.map(p => p.name)));
  const [extra, setExtra] = useState<string[]>([]);
  const [extraName, setExtraName] = useState('');
  const [teams, setTeams] = useState<{ id: string; name: string }[]>([]);
  const [useTeams, setUseTeams] = useState(false);
  const [busy, setBusy] = useState(false);

  // Équipes de la rubrique Équipes, si elles ont été tirées
  useEffect(() => {
    if (!(plan.enabledFeatures ?? []).includes('equipes')) return;
    api.get(`/plans/${plan.id}/teams`).then(r => setTeams((r.data.teams ?? []).map((x: any) => ({ id: x.id, name: x.name })))).catch(() => {});
  }, [plan.id]);

  const choose = (x: Template) => {
    setTpl(x); setMode(x.mode); setDirection(x.direction); setTarget(x.target?.toString() ?? '');
    setName(x.key === 'free' || x.key === 'counter' ? '' : t(`games.scores.templates.${x.key}` as any));
  };
  const addExtra = () => { const n = extraName.trim(); if (n && !extra.includes(n)) setExtra(e => [...e, n]); setExtraName(''); };
  const players = useTeams
    ? teams.map(x => ({ name: x.name, teamId: x.id }))
    : [...people.filter(p => picked.has(p.name)), ...extra.map(n => ({ name: n }))];

  async function create() {
    setBusy(true);
    const ok = await run(() => api.post(`/plans/${plan.id}/scores`, { name, mode, direction, target: target ? Number(target) : null, players }));
    setBusy(false);
    if (ok) onClose();
  }

  const chip = (active: boolean) => `px-3 py-1.5 rounded-full border text-[13px] ${active ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-200 text-slate-700'}`;
  return (
    <Modal title={t('games.scores.newGame')} onClose={onClose}>
      <div className="space-y-4">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">{t('games.scores.which')}</p>
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATES.map(x => <button key={x.key} onClick={() => choose(x)} className={chip(tpl.key === x.key)}>{t(`games.scores.templates.${x.key}` as any)}</button>)}
          </div>
        </div>
        <label className="block text-sm text-slate-700">{t('games.scores.name')}
          <input value={name} onChange={e => setName(e.target.value)} maxLength={40} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="text-xs text-slate-500 mb-1">{t('games.scores.howCount')}</p>
            <div className="flex rounded-lg bg-slate-100 p-0.5">
              {(['rounds', 'counter'] as const).map(m => <button key={m} onClick={() => setMode(m)} className={`flex-1 px-2 py-1 rounded-md text-xs ${mode === m ? 'bg-white text-emerald-700 font-semibold shadow-sm' : 'text-slate-500'}`}>{t(`games.scores.mode_${m}` as any)}</button>)}
            </div>
          </div>
          <div>
            <p className="text-xs text-slate-500 mb-1">{t('games.scores.whoWins')}</p>
            <div className="flex rounded-lg bg-slate-100 p-0.5">
              {(['high', 'low'] as const).map(d => <button key={d} onClick={() => setDirection(d)} className={`flex-1 px-2 py-1 rounded-md text-xs ${direction === d ? 'bg-white text-emerald-700 font-semibold shadow-sm' : 'text-slate-500'}`}>{t(`games.scores.dir_${d}` as any)}</button>)}
            </div>
          </div>
        </div>
        {mode === 'rounds' && (
          <label className="block text-sm text-slate-700">{direction === 'low' ? t('games.scores.limit') : t('games.scores.target')}
            <input value={target} onChange={e => setTarget(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder={t('games.scores.noTarget')} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            <span className="block text-xs text-slate-500 mt-0.5">{direction === 'low' ? t('games.scores.limitHint') : t('games.scores.targetHint')}</span>
          </label>
        )}

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{t('games.scores.players')}</p>
          {teams.length >= 2 && (
            <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={useTeams} onChange={e => setUseTeams(e.target.checked)} className="accent-emerald-600" /> {t('games.scores.useTeams', { names: teams.map(x => x.name).join(', ') })}</label>
          )}
          {!useTeams && (
            <>
              <div className="flex flex-wrap gap-1.5">
                {people.map(p => (
                  <button key={p.name} onClick={() => setPicked(s => { const n = new Set(s); if (n.has(p.name)) n.delete(p.name); else n.add(p.name); return n; })} className={chip(picked.has(p.name))}>{p.name}</button>
                ))}
                {extra.map(n => (
                  <span key={n} className="inline-flex items-center gap-1 pl-3 pr-1 py-1 rounded-full bg-emerald-600 text-white text-[13px]">{n}
                    <button onClick={() => setExtra(e => e.filter(x => x !== n))} className="p-0.5" aria-label={t('games.teams.guestRemove')}><X size={13} /></button></span>
                ))}
              </div>
              <div className="flex gap-2">
                <input value={extraName} onChange={e => setExtraName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addExtra(); }} maxLength={30} placeholder={t('games.scores.addName')} className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                <button onClick={addExtra} disabled={!extraName.trim()} className="px-3 py-2 rounded-lg bg-slate-800 text-white text-sm disabled:opacity-40"><UserPlus size={15} /></button>
              </div>
              <p className="text-xs text-slate-500">{t('games.scores.addNameHint')}</p>
            </>
          )}
        </div>

        <button onClick={create} disabled={busy || !name.trim() || players.length < 1}
          className="w-full py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-40">{t('games.scores.start', { count: players.length })}</button>
        {!name.trim() && <p className="text-xs text-red-600 text-center">{t('games.scores.needName')}</p>}
        {name.trim() && players.length < 1 && <p className="text-xs text-red-600 text-center">{t('games.scores.needPlayer')}</p>}
      </div>
    </Modal>
  );
}

function AddPlayerModal({ g, plan, onClose, run }: { g: Game; plan: Plan; onClose: () => void; run: (a: () => Promise<unknown>) => Promise<boolean> }) {
  const [name, setName] = useState('');
  const [catchUp, setCatchUp] = useState(false);
  const taken = new Set(g.players.map(p => p.name.toLowerCase()));
  const people = participants(plan).filter(p => !taken.has(p.name.toLowerCase()));
  const add = async (player: { name: string; userId?: string | null }) => { if (await run(() => api.put(`/plans/scores/${g.id}`, { addPlayers: [player], catchUp }))) onClose(); };
  return (
    <Modal title={t('games.scores.addPlayer')} onClose={onClose}>
      <div className="space-y-3">
        {people.length > 0 && <div className="flex flex-wrap gap-1.5">{people.map(p => <button key={p.name} onClick={() => add(p)} className="px-3 py-1.5 rounded-full border border-slate-200 text-[13px] text-slate-700 hover:bg-slate-50">{p.name}</button>)}</div>}
        <div className="flex gap-2">
          <input value={name} onChange={e => setName(e.target.value)} maxLength={30} placeholder={t('games.scores.addName')} className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          <button onClick={() => name.trim() && add({ name: name.trim() })} disabled={!name.trim()} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm disabled:opacity-40">{t('games.teams.guestAdd')}</button>
        </div>
        {g.entries.length > 0 && <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={catchUp} onChange={e => setCatchUp(e.target.checked)} className="accent-emerald-600" /> {t('games.scores.catchUp')}</label>}
      </div>
    </Modal>
  );
}

function ScorerModal({ g, plan, onClose, run }: { g: Game; plan: Plan; onClose: () => void; run: (a: () => Promise<unknown>) => Promise<boolean> }) {
  const people = (plan.members ?? []).filter(m => m.rsvp !== 'out' && !(m.user as any).isLight && m.userId !== g.scorerId);
  return (
    <Modal title={t('games.scores.changeScorer')} onClose={onClose}>
      <div className="space-y-1.5">
        <p className="text-sm text-slate-500 mb-2">{t('games.scores.changeScorerHint')}</p>
        {people.map(m => (
          <button key={m.userId} onClick={async () => { if (await run(() => api.put(`/plans/scores/${g.id}/scorer`, { userId: m.userId }))) onClose(); }}
            className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 hover:bg-slate-50">{displayName(m.user)}</button>
        ))}
        {!people.length && <p className="text-sm text-slate-400">{t('games.scores.nobodyElse')}</p>}
      </div>
    </Modal>
  );
}


