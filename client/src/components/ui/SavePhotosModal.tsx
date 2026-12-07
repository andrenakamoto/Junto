import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { CheckCircle2, Download, ImageDown, Loader2 } from 'lucide-react';
import { Modal } from './Modal';
import { t } from '../../i18n';
import { SHARE_BATCH, downloadEach, prepareShare, saveToGallery, shareBatch, type PhotoSource } from '../../lib/savePhotos';

// Fenêtre « Enregistrer les photos » (2026-12-01) : apps = directement dans la galerie, avec la progression ; site sur téléphone =
// photos préparées puis un bouton par paquet qui ouvre le menu de partage (il faut un toucher pour chaque partage). Le ZIP reste
// proposé en secours. Ouverte seulement sur téléphone (sur ordinateur, les appelants lancent le ZIP directement).
export function SavePhotosModal({ mode, title, load, zip, onClose, onSaved }: {
  mode: 'native' | 'share' | 'download'; title: string; load: () => Promise<PhotoSource[]>; zip?: () => Promise<void>; onClose: () => void;
  /** Appelé quand les photos sont enregistrées (toutes, ou tous les paquets partagés) : l'album s'en souvient (2026-12-07) */
  onSaved?: () => void;
}) {
  const [total, setTotal] = useState(0);
  const [done, setDone] = useState(0);
  const [phase, setPhase] = useState<'loading' | 'working' | 'ready' | 'finished' | 'error'>('loading');
  const [failed, setFailed] = useState(0);
  const [batches, setBatches] = useState<File[][]>([]);
  const [shared, setShared] = useState<Set<number>>(new Set());
  const [error, setError] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const items = await load();
        setTotal(items.length);
        setPhase('working');
        if (mode === 'native' || mode === 'download') {
          const bad = await (mode === 'native' ? saveToGallery : downloadEach)(items, setDone);
          setFailed(bad);
          setPhase('finished');
          if (bad < items.length) onSaved?.();
        } else {
          const r = await prepareShare(items, setDone);
          setFailed(r.failed);
          setBatches(r.batches);
          setPhase(r.batches.length ? 'ready' : 'error');
          if (!r.batches.length) setError(t('photos.save.error'));
        }
      } catch (e) {
        setError((e as Error)?.message === 'permission' ? t('photos.save.permission') : t('photos.save.error'));
        setPhase('error');
      }
    })();
  }, []);

  async function share(i: number) {
    try {
      if (await shareBatch(batches[i], title)) {
        const next = new Set(shared).add(i);
        setShared(next);
        if (next.size === batches.length) onSaved?.();
      }
    } catch { setError(t('photos.save.error')); }
  }
  const zipButton = zip && phase !== 'loading' && phase !== 'working' && (
    <button onClick={async () => { onClose(); await zip(); }} className="w-full flex items-center justify-center gap-2 text-sm text-slate-500 underline underline-offset-2 hover:text-slate-800 py-1">
      <Download size={14} />{t('photos.save.zipInstead')}
    </button>
  );
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <Modal title={t('photos.save.title')} onClose={onClose}>
      <div className="space-y-4">
        {(phase === 'loading' || phase === 'working') && (
          <div className="space-y-2">
            {mode === 'download' && <p className="text-xs text-slate-500">{t('photos.save.multiNote')}</p>}
            <p className="flex items-center gap-2 text-sm text-slate-700"><Loader2 size={16} className="animate-spin text-indigo-600" />
              {t(mode === 'native' ? 'photos.save.saving' : mode === 'download' ? 'photos.save.downloading' : 'photos.save.preparing', { done, total: total || '…' })}</p>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-indigo-600 transition-all" style={{ width: `${pct}%` }} /></div>
          </div>
        )}
        {phase === 'finished' && (
          <div className="text-center space-y-1.5">
            <CheckCircle2 size={40} className="mx-auto text-emerald-600" />
            <p className="font-semibold text-slate-900">{t(mode === 'download' ? 'photos.save.downloaded' : 'photos.save.done', { count: total - failed })}</p>
            {mode === 'native' && Capacitor.getPlatform() === 'android' && total - failed > 0 && <p className="text-sm text-slate-500">{t('photos.save.androidAlbum')}</p>}
            {mode === 'download' && total - failed > 0 && <p className="text-sm text-slate-500">{t('photos.save.downloadedWhere')}</p>}
          </div>
        )}
        {phase === 'ready' && (
          <div className="space-y-2">
            <p className="text-sm text-slate-600">{batches.length > 1 ? t('photos.save.readyBatches', { count: batches.length }) : t('photos.save.ready')}</p>
            {batches.map((b, i) => {
              const from = i * SHARE_BATCH + 1, to = from + b.length - 1;
              const ok = shared.has(i);
              return (
                <button key={i} onClick={() => share(i)}
                  className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold ${ok ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
                  {ok ? <CheckCircle2 size={18} /> : <ImageDown size={18} />}
                  {batches.length > 1 ? t('photos.save.shareBatch', { from, to }) : t('photos.save.shareAll', { count: b.length })}
                  {ok && <span className="text-xs font-normal">· {t('photos.save.batchDone')}</span>}
                </button>
              );
            })}
          </div>
        )}
        {failed > 0 && phase !== 'error' && <p className="text-sm text-amber-700">{t('photos.save.failed', { count: failed })}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {zipButton}
        {(phase === 'finished' || phase === 'error') && (
          <button onClick={onClose} className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold">{t('photos.save.close')}</button>
        )}
      </div>
    </Modal>
  );
}
