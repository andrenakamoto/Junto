import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Check, Lightbulb, Mail, Play, Sparkles, X } from 'lucide-react';
import { Modal } from './Modal';
import { t, currentLang } from '../../i18n';
import { useBackClose } from '../../lib/backClose';
import { isDemo } from '../../lib/demo';
import { siteUrl } from '../../lib/siteUrl';
import { HELP_AVAILABLE, HELP_VIDEOS, helpLang, helpPosterUrl, helpVideoUrl, markSeen, seenVideos, type HelpVideo } from '../../lib/helpVideos';

// Fenêtre « Aide » (2026-12-02, bouton « ? » à côté de la cloche) : les vidéos « EvLY en vidéo », puis le guide complet,
// la démo, une suggestion et le contact.
export function HelpModal({ onClose, onGuide, onSuggest }: { onClose: () => void; onGuide: () => void; onSuggest: () => void }) {
  const lang = helpLang();
  const durations = HELP_AVAILABLE[lang] ?? {};
  const list = HELP_VIDEOS.filter(n => durations[n]);
  const [seen, setSeen] = useState(seenVideos());
  const [playing, setPlaying] = useState<HelpVideo | null>(null);

  const row = 'w-full flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-left';
  return (
    <Modal title={t('ui.help.title')} onClose={onClose}>
      <div className="space-y-5">
        <p className="text-sm text-slate-600 -mt-2">{t('ui.help.intro')}</p>

        {list.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">{t('ui.help.videos')}</h3>
            {lang !== currentLang() && <p className="text-xs text-slate-500">{t('ui.help.frenchOnly')}</p>}
            {list.map(n => {
              const done = seen.includes(`${lang}-${n}`);
              return (
                <button key={n} onClick={() => setPlaying(n)} className={row}>
                  <span className="relative w-12 h-16 flex-shrink-0 rounded-lg overflow-hidden bg-slate-800">
                    <img src={helpPosterUrl(lang, n)} alt="" loading="lazy" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    <span className="absolute inset-0 flex items-center justify-center"><span className="w-7 h-7 rounded-full bg-white/90 text-indigo-600 flex items-center justify-center shadow"><Play size={14} className="ml-0.5" /></span></span>
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-slate-900">{t(`ui.help.v${n}` as 'ui.help.v1')}</span>
                    <span className="block text-xs text-slate-500 leading-snug">{t(`ui.help.v${n}Hint` as 'ui.help.v1Hint')}</span>
                  </span>
                  <span className="flex-shrink-0 text-right">
                    {done
                      ? <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"><Check size={13} />{t('ui.help.seen')}</span>
                      : <span className="text-[11px] text-slate-400 tabular-nums">{t('ui.help.seconds', { count: durations[n] })}</span>}
                  </span>
                </button>
              );
            })}
          </section>
        )}

        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">{t('ui.help.more')}</h3>
          <button onClick={() => { onClose(); onGuide(); }} className={row}>
            <span className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center"><BookOpen size={18} /></span>
            <span className="flex-1"><span className="block text-sm font-semibold text-slate-900">{t('ui.help.guide')}</span><span className="block text-xs text-slate-500">{t('ui.help.guideHint')}</span></span>
          </button>
          {!isDemo() && (
            <a href={siteUrl('/demo')} className={row}>
              <span className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center"><Sparkles size={18} /></span>
              <span className="flex-1"><span className="block text-sm font-semibold text-slate-900">{t('ui.help.demo')}</span><span className="block text-xs text-slate-500">{t('ui.help.demoHint')}</span></span>
            </a>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => { onClose(); onSuggest(); }} className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50">
              <Lightbulb size={15} className="text-amber-500" />{t('ui.help.suggest')}
            </button>
            <a href="mailto:info@evly.ch" className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50">
              <Mail size={15} className="text-slate-400" />{t('ui.help.contact')}
            </a>
          </div>
        </section>
      </div>
      {playing && <HelpPlayer lang={lang} n={playing} onClose={() => setPlaying(null)} onEnded={() => { markSeen(lang, playing); setSeen(seenVideos()); }} />}
    </Modal>
  );
}

/** Lecteur plein écran d'une vidéo d'aide (Échap ou retour Android pour fermer) */
export function HelpPlayer({ lang, n, onClose, onEnded }: { lang: string; n: HelpVideo; onClose: () => void; onEnded?: () => void }) {
  useBackClose(onClose);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[90] bg-black/90 flex items-center justify-center p-3" onClick={onClose}>
      <button onClick={onClose} aria-label={t('ui.help.close')} className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25" style={{ top: 'calc(var(--sa-top, 0px) + 12px)' }}>
        <X size={20} />
      </button>
      <video src={helpVideoUrl(lang, n)} poster={helpPosterUrl(lang, n)} controls autoPlay playsInline onEnded={onEnded} onClick={e => e.stopPropagation()}
        className="max-h-full max-w-full rounded-2xl shadow-2xl bg-black" style={{ aspectRatio: '390 / 844', height: 'min(92dvh, 900px)' }} />
    </div>,
    document.body,
  );
}
