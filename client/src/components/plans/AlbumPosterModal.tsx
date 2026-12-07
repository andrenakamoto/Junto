import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Check, Download, Loader2, Printer, Share2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { albumPosterBlob, posterFileName } from '../../lib/albumPoster';
import { saveFile, saveImage } from '../../lib/saveFile';
import { t } from '../../i18n';

// Affiche A4 de l'album avec le QR code (lib/albumPoster.ts) : aperçu, puis télécharger (partage dans les apps), enregistrer dans
// les photos (apps) ou imprimer (site). Utilisée par la carte de l'onglet Infos et par la page de l'album (album sans événement).
export function AlbumPosterModal({ album, onClose }: { album: { title: string; token: string; expiresAt: string }; onClose: () => void }) {
  const [poster, setPoster] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState('');
  const [savedToPhotos, setSavedToPhotos] = useState(false);
  const a = album;

  useEffect(() => {
    let url = '';
    albumPosterBlob(album).then(blob => { url = URL.createObjectURL(blob); setPoster({ blob, url }); }).catch(() => setError(t('common.retryError')));
    return () => { if (url) URL.revokeObjectURL(url); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apps : enregistrer l'affiche dans les photos du téléphone (album « EvLY » sur Android, Photos sur iPhone), comme la story
  async function savePosterToPhotos() {
    if (!poster) return;
    setError('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = () => reject(r.error); r.readAsDataURL(poster.blob);
      });
      await saveImage(dataUrl, posterFileName(a.title));
      setSavedToPhotos(true);
    } catch { setError(t('album.poster.saveError')); }
  }
  async function downloadPoster() {
    if (!poster) return;
    try { await saveFile(poster.blob, posterFileName(a.title), t('album.poster.kicker')); } catch { setError(t('common.retryError')); }
  }
  function printPoster() {
    if (!poster) return;
    const w = window.open('', '_blank'); if (!w) return;
    w.document.write(`<!doctype html><meta charset="utf-8"><title>${a.title.replace(/</g, '&lt;')}</title>
      <style>@page{size:A4;margin:0}html,body{margin:0;height:100%}img{display:block;width:100%;height:100vh;object-fit:contain}</style>
      <img src="${poster.url}"><script>document.querySelector('img').onload=()=>setTimeout(()=>window.print(),200)<\/script>`);
    w.document.close();
  }

  return (
    <Modal title={t('album.poster.title')} onClose={onClose}>
      {!poster ? (
        <div className="py-10 flex flex-col items-center gap-3">
          {error ? <p className="text-sm text-red-600">{error}</p> : <Loader2 className="animate-spin text-slate-400" />}
        </div>
      ) : (
          <div className="text-center space-y-3">
            <img src={poster.url} alt="" className="mx-auto w-full max-w-[300px] rounded-lg border border-slate-200 shadow-sm" />
            <p className="text-sm text-slate-500">{t('album.poster.hint')}</p>
            {savedToPhotos && <p className="text-sm font-semibold text-emerald-700">{t('album.poster.saved')}</p>}
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex flex-wrap justify-center gap-2">
              {Capacitor.isNativePlatform() ? (<>
                <button onClick={savePosterToPhotos} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700">{savedToPhotos ? <Check size={16} /> : <Download size={16} />}{t('album.poster.saveToPhotos')}</button>
                <button onClick={downloadPoster} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50"><Share2 size={16} />{t('album.poster.share')}</button>
              </>) : (
                <button onClick={downloadPoster} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700"><Download size={16} />{t('album.poster.download')}</button>
              )}
              {!Capacitor.isNativePlatform() && (
                <button onClick={printPoster} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50"><Printer size={16} />{t('album.card.print')}</button>
              )}
            </div>
          </div>
      )}
    </Modal>
  );
}
