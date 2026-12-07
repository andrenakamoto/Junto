import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Check, Clapperboard, Download, Loader2, Music, Pause, Play, RotateCcw, Share2, VolumeX } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { saveFile, saveVideo } from '../../lib/saveFile';
import { FILM_MAX_PHOTOS, filmDuration, filmSupported, makeAlbumFilm, previewMusic, type FilmMusic, type FilmPhoto } from '../../lib/albumFilm';
import { t } from '../../i18n';

// Fenêtre « Le film de la soirée » (lib/albumFilm.ts) : choix de la musique (avec écoute), fabrication en direct (aperçu), puis
// partager ou enregistrer. Ouverte depuis la page de l'album par tout le monde, si le téléchargement des photos est permis.

const MUSICS: { key: FilmMusic; label: 'album.film.soft' | 'album.film.festive' | 'album.film.pop' | 'album.film.none' }[] = [
  { key: 'soft', label: 'album.film.soft' }, { key: 'festive', label: 'album.film.festive' }, { key: 'pop', label: 'album.film.pop' }, { key: 'none', label: 'album.film.none' },
];

export function AlbumFilmModal({ title, dateLabel, photos, onClose }: { title: string; dateLabel: string; photos: FilmPhoto[]; onClose: () => void }) {
  const [music, setMusic] = useState<FilmMusic>('soft');
  const [playing, setPlaying] = useState<FilmMusic | null>(null);
  const [phase, setPhase] = useState<'choose' | 'making' | 'done' | 'error'>('choose');
  const [progress, setProgress] = useState<{ p: number; step: 'load' | 'record' }>({ p: 0, step: 'load' });
  const [result, setResult] = useState<{ blob: Blob; url: string; name: string } | null>(null);
  const [error, setError] = useState('');
  const stopPreview = useRef<(() => void) | null>(null);
  const signal = useRef({ cancelled: false });
  const preview = useRef<HTMLDivElement>(null);
  const supported = filmSupported();
  const native = Capacitor.isNativePlatform();
  const [saved, setSaved] = useState(false);
  const count = Math.min(photos.length, FILM_MAX_PHOTOS);

  useEffect(() => () => { stopPreview.current?.(); signal.current.cancelled = true; }, []);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  function listen(m: FilmMusic) {
    stopPreview.current?.(); stopPreview.current = null;
    if (playing === m || m === 'none') { setPlaying(null); return; }
    stopPreview.current = previewMusic(m);
    setPlaying(m);
    setTimeout(() => setPlaying(p => (p === m ? null : p)), 8300);
  }

  async function make() {
    stopPreview.current?.(); setPlaying(null);
    setPhase('making'); setError(''); signal.current = { cancelled: false };
    try {
      const { blob, ext } = await makeAlbumFilm({
        photos, music, signal: signal.current,
        texts: { title, date: dateLabel, kicker: t('album.page.title'), outroTitle: t('album.film.outroTitle'), outroSub: t('album.film.outroSub') },
        onProgress: (p, step) => setProgress({ p, step }),
        onCanvas: c => {
          if (!preview.current) return;
          c.className = 'w-full h-full rounded-xl';
          preview.current.replaceChildren(c);
        },
      });
      const slug = title.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 40) || 'album';
      setResult({ blob, url: URL.createObjectURL(blob), name: `film-${slug}.${ext}` });
      setPhase('done');
    } catch (e) {
      if ((e as Error)?.message === 'cancelled') return;
      setError(t((e as Error)?.message === 'unsupported' ? 'album.film.unsupported' : 'album.film.error'));
      setPhase('error');
    }
  }

  // Partager : menu de partage avec la vidéo (WhatsApp, Instagram…) ; apps : saveFile ouvre le partage natif ; sinon téléchargement
  const file = result ? new File([result.blob], result.name, { type: result.blob.type }) : null;
  const canShareFile = !!file && !Capacitor.isNativePlatform() && typeof navigator.canShare === 'function' && (() => { try { return navigator.canShare({ files: [file] }); } catch { return false; } })();
  async function share() {
    if (!file) return;
    try { await navigator.share({ files: [file], title }); } catch { /* partage annulé */ }
  }
  // Apps : « Enregistrer dans mes photos » (galerie) et « Partager » (menu de partage du téléphone) ; site : téléchargement
  async function save() {
    if (!result) return;
    setError('');
    try { if ((await saveVideo(result.blob, result.name)) === 'gallery') setSaved(true); } catch { setError(t('album.film.saveError')); }
  }
  async function shareNative() {
    if (!result) return;
    try { await saveFile(result.blob, result.name, title); } catch { setError(t('album.film.error')); }
  }

  const secs = Math.round(filmDuration(count));

  return (
    <Modal title={t('album.film.title')} onClose={() => { signal.current.cancelled = true; onClose(); }}>
      {!supported ? (
        <p className="text-sm text-slate-600">{t('album.film.unsupported')}</p>
      ) : phase === 'choose' ? (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">{t('album.film.intro', { count, secs })}</p>
          <div>
            <p className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5"><Music size={15} />{t('album.film.music')}</p>
            <div className="space-y-1.5">
              {MUSICS.map(m => (
                <div key={m.key} className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 ${music === m.key ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-white'}`}>
                  <button onClick={() => setMusic(m.key)} className="flex-1 flex items-center gap-2.5 text-left">
                    <span className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${music === m.key ? 'border-indigo-600 bg-indigo-600 shadow-[inset_0_0_0_3px_white]' : 'border-slate-300'}`} />
                    <span className="font-semibold text-slate-800 text-sm">{t(m.label)}</span>
                  </button>
                  {m.key === 'none'
                    ? <VolumeX size={18} className="text-slate-400 mr-1.5" />
                    : (
                      <button onClick={() => listen(m.key)} aria-label={t('album.film.listen')} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
                        {playing === m.key ? <Pause size={14} /> : <Play size={14} />}{t('album.film.listen')}
                      </button>
                    )}
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-1.5">{t('album.film.musicNote')}</p>
          </div>
          <button onClick={make} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700">
            <Clapperboard size={18} />{t('album.film.create')}
          </button>
        </div>
      ) : phase === 'making' ? (
        <div className="space-y-3 text-center">
          <div ref={preview} className="mx-auto w-40 aspect-[9/16] rounded-xl bg-slate-900 overflow-hidden flex items-center justify-center">
            <Loader2 className="animate-spin text-white/60" />
          </div>
          <p className="text-sm font-semibold text-slate-800">{t(progress.step === 'load' ? 'album.film.loading' : 'album.film.recording')}</p>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-indigo-600 transition-all" style={{ width: `${Math.round(progress.p * 100)}%` }} /></div>
          <p className="text-xs text-slate-500">{t('album.film.keepOpen')}</p>
        </div>
      ) : phase === 'done' && result ? (
        <div className="space-y-3 text-center">
          <video src={result.url} controls playsInline className="mx-auto w-48 aspect-[9/16] rounded-xl bg-black" />
          <p className="text-sm text-slate-600">{t('album.film.ready')}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {canShareFile && (
              <button onClick={share} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700"><Share2 size={16} />{t('album.film.share')}</button>
            )}
            <button onClick={save} disabled={saved} className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold ${canShareFile ? 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' : 'bg-indigo-600 text-white hover:bg-indigo-700'} disabled:opacity-70`}>
              {saved ? <Check size={16} /> : <Download size={16} />}{t(saved ? 'album.film.saved' : native ? 'album.film.saveGallery' : 'album.film.save')}
            </button>
            {native && (
              <button onClick={shareNative} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"><Share2 size={16} />{t('album.film.share')}</button>
            )}
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button onClick={() => { setResult(null); setSaved(false); setPhase('choose'); }} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"><RotateCcw size={14} />{t('album.film.again')}</button>
        </div>
      ) : (
        <div className="space-y-3 text-center">
          <p className="text-sm text-red-600">{error}</p>
          <button onClick={() => setPhase('choose')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"><RotateCcw size={14} />{t('album.film.again')}</button>
        </div>
      )}
    </Modal>
  );
}
