import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Car, Compass, MapPin, Receipt, Sparkles } from 'lucide-react';
import { t } from '../../i18n';

// Effets et navigation du site d'accueil (2026-11-21, demande de l'utilisateur : « plus dynamique, avec des effets, une navigation
// interactive et innovante »). Sans bibliothèque : IntersectionObserver, CSS et un peu de pointeur. Tout se coupe avec
// prefers-reduced-motion (le contenu reste affiché, sans mouvement).

export const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

/** Vrai dès que l'élément arrive à l'écran (une seule fois) */
// Prérendu pour Google (scripts/prerender.mjs) : tout est affiché, sinon les blocs resteraient transparents dans le HTML
export const isPrerender = () => !!(globalThis as { __EVLY_PRERENDER__?: boolean }).__EVLY_PRERENDER__;

export function useInView<T extends Element>(margin = '-10% 0px') {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(isPrerender);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined' || reducedMotion()) { setSeen(true); return; }
    const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { setSeen(true); io.disconnect(); } }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return [ref, seen] as const;
}

/** Apparition en glissant vers le haut quand le bloc arrive à l'écran */
export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={`transition-all duration-700 ease-out ${seen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/** Titre qui apparaît mot par mot */
export function WordReveal({ text, className = '' }: { text: string; className?: string }) {
  const [ref, seen] = useInView<HTMLSpanElement>('0px');
  return (
    <span ref={ref} className={className}>
      {text.split(' ').map((w, i) => (
        <span key={i} className={`inline-block transition-all duration-500 ease-out ${seen ? 'opacity-100 translate-y-0 blur-0' : 'opacity-0 translate-y-3 blur-[2px]'}`} style={{ transitionDelay: `${i * 90}ms` }}>
          {w}&nbsp;
        </span>
      ))}
    </span>
  );
}

/** Fin de phrase qui change toute seule (« … samedi », « … à l'AG ») */
export function RotatingWords({ words, className = '' }: { words: string[]; className?: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reducedMotion()) return;
    const id = setInterval(() => setI(x => (x + 1) % words.length), 2400);
    return () => clearInterval(id);
  }, [words.length]);
  return <span key={i} className={`inline-block animate-[landingIn_.45s_ease-out] ${className}`}>{words[i]}</span>;
}

/** Chiffre qui défile jusqu'à sa valeur quand il arrive à l'écran ; template = texte avec {{n}} */
export function CountUp({ from, to, render, duration = 1400 }: { from: number; to: number; render: (n: number) => string; duration?: number }) {
  const [ref, seen] = useInView<HTMLSpanElement>();
  const [n, setN] = useState(reducedMotion() ? to : from);
  useEffect(() => {
    if (!seen || reducedMotion()) { if (seen) setN(to); return; }
    let raf = 0; const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / duration), e = 1 - Math.pow(1 - k, 3);
      setN(Math.round(from + (to - from) * e));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [seen, from, to, duration]);
  return <span ref={ref}>{render(n)}</span>;
}

/** Carte qui s'incline légèrement sous la souris (ordinateur seulement) */
export function Tilt({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.MouseEvent) => {
    const el = ref.current; if (!el || !finePointer() || reducedMotion()) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(700px) rotateX(${-y * 7}deg) rotateY(${x * 7}deg) translateY(-3px)`;
  };
  const leave = () => { if (ref.current) ref.current.style.transform = ''; };
  return <div ref={ref} onMouseMove={move} onMouseLeave={leave} className={`transition-transform duration-200 ease-out will-change-transform ${className}`}>{children}</div>;
}

/** Bouton « aimanté » : il suit un peu le curseur */
export function Magnetic({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const move = (e: React.MouseEvent) => {
    const el = ref.current; if (!el || !finePointer() || reducedMotion()) return;
    const r = el.getBoundingClientRect();
    el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.15}px, ${(e.clientY - r.top - r.height / 2) * 0.25}px)`;
  };
  const leave = () => { if (ref.current) ref.current.style.transform = ''; };
  return <span ref={ref} onMouseMove={move} onMouseLeave={leave} className="inline-flex transition-transform duration-200 ease-out">{children}</span>;
}

/** Pluie de confettis (une fois, à l'endroit du composant) */
export function Confetti({ burst }: { burst: number }) {
  if (!burst || reducedMotion()) return null;
  const colors = ['#ea5a2b', '#f59e0b', '#10b981', '#6366f1', '#ec4899', '#facc15'];
  return (
    <div key={burst} aria-hidden className="pointer-events-none absolute inset-0 overflow-visible z-20">
      {Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2, d = 70 + (i * 37) % 70;
        const style = { left: '50%', top: '40%', background: colors[i % colors.length], '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d - 40}px`, '--r': `${(i * 67) % 360}deg` } as CSSProperties;
        return <span key={i} className="absolute w-2 h-3 rounded-sm animate-[landingConfetti_1s_ease-out_forwards]" style={style} />;
      })}
    </div>
  );
}

const PEOPLE = [['Emma', 'in'], ['Noah', 'in'], ['Julie', 'in'], ['Tom', 'maybe'], ['Léa', 'in']] as const;

// ------------------------------------------------------------------------------------------------ Histoire d'un samedi
const STEPS = ['s1', 's2', 's3', 's4', 's5'] as const;

const CHAT_NAMES = ['Emma', 'Noah', 'Tom', 'Léa', 'Julie', 'Hugo'];
const CHAT_COLORS = ['text-pink-300', 'text-sky-300', 'text-amber-300', 'text-emerald-300', 'text-violet-300', 'text-orange-300'];

/** Fil de discussion qui déborde : un message toutes les 0,35 s, le fil remonte, l'écran est plein */
function ChatFlood() {
  const [count, setCount] = useState(reducedMotion() ? 16 : 6);
  useEffect(() => {
    if (reducedMotion()) return;
    const id = setInterval(() => setCount(c => c + 1), 350);
    return () => clearInterval(id);
  }, []);
  const lines = Array.from({ length: count }, (_, i) => i);
  return (
    <div className="absolute inset-0 bg-[#111318] pt-7 overflow-hidden">
      <div className="absolute inset-x-0 top-7 bottom-0 flex flex-col justify-end gap-1.5 px-3 pb-[68px]">
        {lines.slice(-16).map(i => {
          const who = i % CHAT_NAMES.length, mine = i % 5 === 3;
          return (
            <div key={i} className={`max-w-[82%] rounded-2xl px-3 py-1.5 animate-[landingIn_.3s_ease-out] ${mine ? 'self-end bg-[#2b3a55]' : 'self-start bg-[#262a33]'}`}>
              {!mine && <p className={`text-[10px] font-bold ${CHAT_COLORS[who]}`}>{CHAT_NAMES[who]}</p>}
              <p className="text-xs text-slate-100">{t(`landing.fx.chat${(i % 16) + 1}` as 'landing.fx.chat1')}</p>
            </div>
          );
        })}
      </div>
      {/* Le haut s'assombrit : on sent que le fil continue au-dessus */}
      <div className="absolute inset-x-0 top-6 h-16 bg-gradient-to-b from-[#111318] to-transparent pointer-events-none" />
      <p className="absolute left-1/2 -translate-x-1/2 bottom-8 whitespace-nowrap rounded-full bg-red-600 text-white text-sm font-bold px-4 py-1.5 shadow-lg shadow-black/50">
        <CountUp from={0} to={143} duration={1200} render={n => t('landing.compare.unread').replace(/\d+/, String(n))} />
      </p>
    </div>
  );
}

function StoryScreen({ step }: { step: number }) {
  const card = (compact = false) => (
    <div className={`rounded-2xl bg-white shadow-md ${compact ? 'p-3' : 'p-4'}`}>
      {!compact && <p className="inline-block rounded-full bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 mb-2">{t('landing.fx.created')}</p>}
      <p className={`font-serif font-bold text-slate-900 ${compact ? 'text-base' : 'text-xl'}`}>{t('landing.mock.title')}</p>
      <p className="mt-1 inline-block rounded-lg bg-orange-50 text-orange-700 text-xs font-bold px-2 py-1">{t('landing.mock.when')}</p>
      <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} />{t('landing.mock.where')}</p>
    </div>
  );
  // Étape 1 : le groupe déborde — l'écran se remplit de messages qui continuent d'arriver (2026-11-21, demande de l'utilisateur)
  if (step === 0) return <ChatFlood />;
  return (
    <div key={`s${step}`} className="absolute inset-0 bg-slate-100 p-3 pt-7 space-y-2 animate-[landingIn_.45s_ease-out]">
      {step === 1 && card()}
      {step === 2 && (<>
        {card(true)}
        {PEOPLE.map(([name, r], i) => (
          <div key={name} className="flex items-center gap-2 rounded-xl bg-white shadow-sm px-3 py-1.5 animate-[landingIn_.35s_ease-out_both]" style={{ animationDelay: `${150 + i * 160}ms` }}>
            <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">{name[0]}</span>
            <span className="flex-1 text-sm font-semibold text-slate-800">{name}</span>
            <span className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${r === 'in' ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-700'}`}>{r === 'in' ? t('landing.mock.in') : t('landing.mock.maybe')}</span>
          </div>
        ))}
      </>)}
      {step === 3 && (<>
        {card(true)}
        <div className="rounded-2xl bg-white shadow-sm p-3">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">{t('landing.fx.bringTitle')}</p>
          {(['bring1', 'bring2', 'bring3'] as const).map((k, i) => (
            <p key={k} className={`mt-1.5 text-sm animate-[landingIn_.35s_ease-out_both] ${i === 2 ? 'text-slate-400' : 'text-slate-800'}`} style={{ animationDelay: `${150 + i * 160}ms` }}>{t(`landing.fx.${k}`)}</p>
          ))}
        </div>
        <p className="flex items-center gap-2 rounded-2xl bg-white shadow-sm p-3 text-sm text-slate-800 animate-[landingIn_.35s_ease-out_both]" style={{ animationDelay: '700ms' }}><Car size={16} className="text-indigo-600" />{t('landing.fx.car')}</p>
        <p className="flex items-center gap-2 rounded-2xl bg-white shadow-sm p-3 text-sm text-slate-800 animate-[landingIn_.35s_ease-out_both]" style={{ animationDelay: '900ms' }}><Receipt size={16} className="text-indigo-600" />{t('landing.fx.expenses')}</p>
      </>)}
      {step === 4 && (<>
        <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800"><Compass size={16} className="text-indigo-600" />{t('landing.fx.nearYou')}</p>
        {(['idea1', 'idea2', 'idea3'] as const).map((k, i) => (
          <div key={k} className="rounded-2xl bg-white shadow-sm p-3 animate-[landingIn_.35s_ease-out_both]" style={{ animationDelay: `${i * 170}ms` }}>
            <p className="text-sm font-semibold text-slate-900">{t(`landing.fx.${k}`)}</p>
            <p className="mt-0.5 text-xs text-slate-500">{['2 km', '4 km', '11 km'][i]}</p>
          </div>
        ))}
        <p className="mt-1 rounded-xl bg-indigo-600 text-white text-center text-sm font-bold py-2.5 animate-[landingIn_.35s_ease-out_both]" style={{ animationDelay: '600ms' }}><Sparkles size={14} className="inline mr-1" />{t('landing.fx.goCircle')}</p>
      </>)}
    </div>
  );
}

/** Cadre de téléphone dessiné (300 × 540), encoche comprise ; l'écran est le contenu */
export function PhoneShell({ children, className = '', screen = 'bg-slate-100' }: { children: ReactNode; className?: string; screen?: string }) {
  return (
    <div className={`relative w-[300px] h-[540px] rounded-[44px] border-[10px] border-slate-800 ${screen} shadow-2xl shadow-black/30 overflow-hidden ${className}`}>
      <div className="absolute top-0 inset-x-0 h-6 bg-slate-800 flex justify-center z-20"><span className="w-24 h-4 rounded-b-2xl bg-slate-900" /></div>
      {children}
    </div>
  );
}

/** Histoire au défilement : le téléphone reste collé (en haut sur téléphone, à droite sur grand écran) et son écran suit l'étape
 *  lue. Sert à « Comment ça marche » et au Secret Santa (2026-12-01). `fade` = dégradé derrière le téléphone collé sur téléphone,
 *  de la couleur du fond de la section (classes écrites en entier pour Tailwind). */
export function StickyStory({ steps, screen, dark = false, fade, accent = 'bg-indigo-600', label = 'text-indigo-600' }: {
  steps: { title: string; text: string }[]; screen: (step: number) => ReactNode; dark?: boolean; fade: string; accent?: string; label?: string;
}) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    // On suit les cartes de texte : au milieu de l'écran sur grand écran ; sur téléphone, dans le bas de l'écran (sous le téléphone collé)
    const wide = window.matchMedia?.('(min-width: 1024px)').matches;
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
    }, { rootMargin: wide ? '-45% 0px -45% 0px' : '-60% 0px -25% 0px' });
    refs.current.forEach(el => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div className="relative max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-x-12">
      <div className={`lg:order-2 sticky top-28 md:top-16 lg:top-28 z-10 -mx-4 px-4 pt-2 lg:mx-0 lg:px-0 lg:pt-0 h-[316px] sm:h-[376px] lg:h-[560px] flex justify-center pointer-events-none bg-gradient-to-b ${fade} lg:bg-none`}>
        <PhoneShell className="origin-top scale-[0.56] sm:scale-[0.68] lg:scale-100">
          {screen(active)}
          {/* Avancement : un point par étape */}
          <div className="absolute bottom-2 inset-x-0 flex justify-center gap-1.5 z-20">
            {steps.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === active ? `w-5 ${accent}` : 'w-1.5 bg-slate-300'}`} />)}
          </div>
        </PhoneShell>
      </div>
      <div className="lg:order-1">
        {steps.map((s, i) => (
          <div key={i} className="min-h-[62vh] lg:min-h-[80vh] flex items-end lg:items-center pb-6 lg:pb-0">
            <div ref={el => { refs.current[i] = el; }} data-step={i}
              className={`w-full rounded-3xl lg:bg-transparent shadow-lg lg:shadow-none border lg:border-0 p-5 lg:p-0 transition-all duration-500 ${dark ? 'bg-[#3a1012]/95 border-white/10' : 'bg-white/95 border-slate-200'} ${active === i ? 'opacity-100 translate-y-0' : 'opacity-40 lg:opacity-30 lg:translate-y-2'}`}>
              <p className={`text-sm font-bold ${label}`}>{i + 1} / {steps.length}</p>
              <h3 className={`mt-2 font-serif text-2xl sm:text-3xl font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>{s.title}</h3>
              <p className={`mt-3 leading-relaxed text-base sm:text-lg max-w-md ${dark ? 'text-rose-50/85' : 'text-slate-600'}`}>{s.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Section « Comment ça marche » : le téléphone reste en place et son écran change à chaque étape du défilement */
export function StoryScroll() {
  return <StickyStory steps={STEPS.map(k => ({ title: t(`landing.fx.${k}.title`), text: t(`landing.fx.${k}.text`) }))}
    screen={step => <StoryScreen step={step} />} fade="from-slate-50 via-slate-50 to-slate-50/0" />;
}

// ------------------------------------------------------------------------------------------------ Navigation de côté
export interface NavSection { id: string; label: string }

/** Points sur le bord (section en cours) et barre de progression sous l'en-tête */
export function SideNav({ sections }: { sections: NavSection[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? window.scrollY / h : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
    }, { rootMargin: '-40% 0px -55% 0px' }) : null;
    sections.forEach(s => { const el = document.getElementById(s.id); if (el && io) io.observe(el); });
    return () => { window.removeEventListener('scroll', onScroll); io?.disconnect(); };
  }, [sections]);
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  return (
    <>
      <div aria-hidden className="fixed top-28 md:top-16 inset-x-0 h-1 z-40 pointer-events-none">
        <div className="h-full bg-gradient-to-r from-orange-500 to-indigo-600 origin-left" style={{ transform: `scaleX(${progress})` }} />
      </div>
      <nav aria-label="Sections" className="hidden md:flex fixed right-4 top-1/2 -translate-y-1/2 z-40 flex-col gap-3">
        {sections.map(s => (
          <button key={s.id} onClick={() => go(s.id)} aria-current={active === s.id} className="group relative flex items-center justify-end">
            <span className="absolute right-6 whitespace-nowrap rounded-lg bg-slate-900 text-white text-xs font-semibold px-2.5 py-1 opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 transition-all">{s.label}</span>
            <span className={`block rounded-full transition-all ${active === s.id ? 'w-3 h-3 bg-indigo-600 ring-4 ring-indigo-600/20' : 'w-2.5 h-2.5 bg-slate-400/70 group-hover:bg-indigo-400'}`} />
          </button>
        ))}
      </nav>
    </>
  );
}
