import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import api from '../../services/api';

interface Item {
  id: string;
  type: 'message' | 'photo';
  createdAt: string;
  resolvedAt: string;
  resolution: 'deleted' | 'removed' | 'dismissed' | null;
  reason: string | null;
  reporter: string;
  resolvedBy: string | null;
  subject: string;
  where: string | null;
}

const dateFmt = new Intl.DateTimeFormat('fr-CH', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const DECISION: Record<string, { label: string; cls: string }> = {
  deleted: { label: 'Message supprimé', cls: 'bg-red-50 text-red-700 border-red-200' },
  removed: { label: 'Photo retirée', cls: 'bg-red-50 text-red-700 border-red-200' },
  dismissed: { label: 'Classé sans suite', cls: 'bg-slate-50 text-slate-600 border-slate-200' },
};
type Filter = 'all' | 'message' | 'photo';

// Historique des signalements traités (serveur : GET /admin/reports/history, 2026-12-05) : quoi, qui l'a signalé, motif,
// décision, quand et par qui. Le texte d'un message n'y est plus : sa copie est effacée à la décision.
export function ReportHistoryPanel() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const load = () => api.get('/admin/reports/history').then(res => setItems(res.data)).catch(() => setItems([]));
    load();
    window.addEventListener('evly-reports-changed', load);
    return () => window.removeEventListener('evly-reports-changed', load);
  }, []);

  if (!items) return null;
  const shown = items.filter(i => filter === 'all' || i.type === filter);
  const visible = showAll ? shown : shown.slice(0, 20);
  const pill = (active: boolean) => `text-xs px-3 py-1 rounded-full border ${active ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`;

  return (
    <section className="mb-8">
      <h2 className="text-lg font-bold text-slate-800 mb-1 flex items-center gap-2">
        <History size={17} className="text-slate-400" />Historique des signalements
        <span className="text-xs font-semibold text-slate-400">{items.length}</span>
      </h2>
      <p className="text-xs text-slate-500 mb-3">
        Signalements déjà traités, les plus récents d'abord. Le texte des messages n'est plus gardé après la décision.
      </p>
      <div className="flex gap-2 mb-3">
        <button className={pill(filter === 'all')} onClick={() => setFilter('all')}>Tous</button>
        <button className={pill(filter === 'message')} onClick={() => setFilter('message')}>Messages</button>
        <button className={pill(filter === 'photo')} onClick={() => setFilter('photo')}>Photos</button>
      </div>
      {shown.length === 0 ? (
        <p className="text-sm text-slate-400 bg-white border border-slate-200 rounded-xl px-4 py-3">Aucun signalement traité pour l'instant.</p>
      ) : (
        <ul className="space-y-2">
          {visible.map(i => {
            const d = DECISION[i.resolution ?? 'dismissed'] ?? DECISION.dismissed;
            return (
              <li key={`${i.type}-${i.id}`} className="bg-white border border-slate-200 rounded-xl px-4 py-3 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-800">{i.subject}</span>
                  <span className={`text-[11px] font-semibold border rounded-full px-2 py-0.5 ${d.cls}`}>{d.label}</span>
                </div>
                {i.where && <p className="text-xs text-slate-500">{i.where}</p>}
                {i.reason && <p className="text-xs text-slate-600"><strong>Motif :</strong> {i.reason}</p>}
                <p className="text-[11px] text-slate-400">
                  Signalé par @{i.reporter} le {dateFmt.format(new Date(i.createdAt))} · traité le {dateFmt.format(new Date(i.resolvedAt))}
                  {i.resolvedBy ? ` par @${i.resolvedBy}` : ''}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      {!showAll && shown.length > 20 && (
        <button onClick={() => setShowAll(true)} className="mt-3 text-sm font-semibold text-indigo-600 hover:text-indigo-700">Tout afficher ({shown.length})</button>
      )}
    </section>
  );
}
