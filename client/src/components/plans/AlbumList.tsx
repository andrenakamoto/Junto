import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, ChevronDown } from 'lucide-react';
import api from '../../services/api';
import { useResync } from '../../hooks/useResync';
import { intlLocale, t } from '../../i18n';

// Albums souvenirs encore ouverts (2026-12-01, demande de l'utilisateur : une fois l'événement effacé, l'album était difficile à
// retrouver). Comme les capsules temporelles : une section repliable dans la colonne du Cercle et dans « Tous mes événements »,
// pour les personnes qui ont participé à l'événement, pendant les 7 jours où l'album reste ouvert (serveur : GET /albums/circle/:id,
// /albums/mine). Toucher un album ouvre sa page (/album?t=…), qui ramène à l'événement tant qu'il existe.

export interface AlbumSummary { id: string; token: string; title: string; eventEnd: string; expiresAt: string; planId: string | null; photoCount: number }

const OPEN_KEY = 'evly_albums_open';
const fmt = (iso: string) => new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'short' }).format(new Date(iso));

export function AlbumList({ list }: { list: AlbumSummary[] }) {
  // Ouverte par défaut (les albums ne durent que 7 jours) ; repliée d'un toucher sur le titre, mémorisé sur l'appareil
  const [open, setOpen] = useState(() => { try { return localStorage.getItem(OPEN_KEY) !== '0'; } catch { return true; } });
  const navigate = useNavigate();
  if (!list.length) return null;
  const toggle = () => { const next = !open; setOpen(next); try { localStorage.setItem(OPEN_KEY, next ? '1' : '0'); } catch { /* rien */ } };
  return (
    <div className="space-y-2">
      <button onClick={toggle} aria-expanded={open} className="w-full flex items-center gap-1.5 px-1 py-1 text-left">
        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">📸 {t('album.list.section')} ({list.length})</span>
        <ChevronDown size={14} className={`ml-auto text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && list.map(a => (
        <button key={a.id} onClick={() => navigate(`/album?t=${a.token}`)}
          className="w-full flex items-center gap-3 p-3 rounded-2xl border border-slate-200 bg-white shadow-sm text-left hover:bg-slate-50">
          <span className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center flex-shrink-0"><Camera size={20} className="text-rose-500" /></span>
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-semibold text-slate-800 truncate">{a.title}</span>
            <span className="block text-xs text-slate-500">
              {a.photoCount ? t('album.list.photos', { count: a.photoCount }) : t('album.list.noPhoto')} · {t('album.list.until', { date: fmt(a.expiresAt) })}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

function useAlbums(url: string, refreshKey?: unknown) {
  const [list, setList] = useState<AlbumSummary[]>([]);
  const load = () => api.get(url).then(r => setList(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  useEffect(() => { load(); }, [url, refreshKey]);
  useResync(load);
  return list;
}

// Colonne du Cercle : les albums de ce Cercle
export function CircleAlbums({ circleId }: { circleId: string }) {
  return <AlbumList list={useAlbums(`/albums/circle/${circleId}`)} />;
}

// « Tous mes événements » : mes albums de tous les Cercles (aussi ceux d'un événement où j'étais invité de l'extérieur)
export function MyAlbums({ refreshKey }: { refreshKey?: unknown }) {
  return <AlbumList list={useAlbums('/albums/mine', refreshKey)} />;
}
