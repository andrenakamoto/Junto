import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Garland, Snowfall } from '../components/noel/ChristmasDecor';
import { requestNewPlan } from '../lib/newPlanIntent';
import { santaSeason } from '../lib/season';
import {
  ArrowRight, Briefcase, CalendarCheck, CalendarClock, CalendarPlus, Camera, Car, Compass, Dices, EyeOff, FileDown, FileText, Gift, Globe, HandHelping,
  HeartHandshake, Image, Languages, Layers, Link2, ListChecks, Lock, Mail, Megaphone, MessageCircle, MessagesSquare, Mountain, Network,
  Package, PartyPopper, Play, Repeat, ShoppingBasket, Shuffle, Sparkles, Ticket, Users, Vote, type LucideIcon,
} from 'lucide-react';
import { LogoFull } from '../components/ui/Logo';
import { LanguagePicker } from '../components/ui/LanguagePicker';
import { Modal } from '../components/ui/Modal';
import { countStep, type ClientFunnelStep } from '../lib/funnel';
import { Magnetic, PhoneShell, Reveal, RotatingWords, SideNav, Tilt, WordReveal, reducedMotion, useInView } from '../components/landing/LandingFx';
import { HeroPhone } from '../components/landing/LandingPhones';
import { siteUrl } from '../lib/siteUrl';
import { HELP_AVAILABLE, HELP_VIDEOS, helpLang, helpPosterUrl, type HelpVideo } from '../lib/helpVideos';
import { HelpPlayer } from '../components/ui/HelpModal';
import { LANGUAGES, currentLang, setLanguage, t } from '../i18n';
import { AUDIENCES, landingPath, type Audience } from '../lib/landingPaths';

// Site d'accueil d'EvLY (page / sur le web, 2026-11-17). Les apps ouvrent la connexion, une personne connectée va à ses événements.
// Refait le 2026-12-13 (demande de l'utilisateur : « on répète certaines choses, c'est long, il faudrait cibler plus vite qui regarde
// la page ; à un professionnel, il ne faut pas parler d'apéro ») : on choisit d'abord son public — Amis et famille, Associations et
// clubs, Professionnels — et la page ne montre plus que ce qui le concerne. Une adresse par public (/amis, /associations,
// /professionnels, aussi pour Google), choix gardé sur l'appareil (evly_home_audience), sélecteur toujours visible dans l'en-tête
// pour passer de l'un à l'autre. Un seul bouton principal « Créer mon compte » partout (pas de libellé par public : on croirait à
// des comptes payants). Textes : i18n/<langue>/landing.ts (`aud`). Compteurs : home, home_<public>, funnel_cta_home(_<public>).

const APP_STORE_URL = 'https://apps.apple.com/app/id6818454100';
const GOOGLE_PLAY_URL = 'https://play.google.com/store/apps/details?id=ch.evly.app';
const signupUrl = '/auth?mode=inscription';
const STORE_KEY = 'evly_home_audience';

// Publics et adresses par langue (/amis, /de/vereine…) : lib/landingPaths.ts
export type { Audience };
const audPath = (a: Audience | null) => landingPath(currentLang(), a);

type ExtraKey = 'album' | 'santa' | 'sorties' | 'videos' | 'brochure' | 'brochurePro' | 'demoAg' | 'demoOrga' | 'demoAnnonce' | 'demoCours' | 'contact';
type FeatureKey = 'f1' | 'f2' | 'f3' | 'f4';
interface Feature { key: FeatureKey; Icon: LucideIcon; rows: number; meter?: [number, number] }

// Couleurs écrites en entier pour Tailwind. Le bouton d'inscription garde la couleur de marque partout.
const TONES = {
  friends: { text: 'text-orange-600', bg: 'bg-orange-500', soft: 'bg-orange-50', ring: 'ring-orange-400', border: 'border-orange-400', grad: 'from-orange-500 to-rose-500', halo: 'bg-orange-200/50', page: 'from-orange-50' },
  clubs: { text: 'text-emerald-700', bg: 'bg-emerald-500', soft: 'bg-emerald-50', ring: 'ring-emerald-400', border: 'border-emerald-400', grad: 'from-emerald-500 to-teal-600', halo: 'bg-emerald-200/50', page: 'from-emerald-50' },
  pros: { text: 'text-violet-700', bg: 'bg-violet-500', soft: 'bg-violet-50', ring: 'ring-violet-400', border: 'border-violet-400', grad: 'from-violet-500 to-fuchsia-600', halo: 'bg-violet-200/50', page: 'from-violet-50' },
} as const;

const AUD: Record<Audience, { emoji: string; demo: string; features: Feature[]; more: LucideIcon[]; extras: ExtraKey[] }> = {
  friends: {
    emoji: '🍻', demo: 'amis',
    features: [
      { key: 'f1', Icon: Users, rows: 3, meter: [7, 9] },
      { key: 'f2', Icon: ShoppingBasket, rows: 4 },
      { key: 'f3', Icon: EyeOff, rows: 3 },
      { key: 'f4', Icon: Camera, rows: 3, meter: [214, 600] },
    ],
    more: [MessageCircle, CalendarCheck, Dices, Car, Compass, Briefcase],
    extras: ['album', 'santa', 'sorties', 'videos'],
  },
  clubs: {
    emoji: '🏛️', demo: 'assemblee',
    features: [
      { key: 'f1', Icon: Vote, rows: 3, meter: [31, 34] },
      { key: 'f2', Icon: HandHelping, rows: 4 },
      { key: 'f3', Icon: Repeat, rows: 3, meter: [14, 20] },
      { key: 'f4', Icon: ListChecks, rows: 4 },
    ],
    more: [Package, CalendarCheck, MessagesSquare, Megaphone, Link2, FileText],
    extras: ['demoAg', 'demoOrga', 'brochure', 'contact'],
  },
  pros: {
    emoji: '🎟️', demo: 'annonce',
    features: [
      { key: 'f1', Icon: Image, rows: 3, meter: [38, 40] },
      { key: 'f2', Icon: Ticket, rows: 3 },
      { key: 'f3', Icon: Repeat, rows: 3, meter: [12, 14] },
      { key: 'f4', Icon: Compass, rows: 3 },
    ],
    more: [Camera, CalendarClock, ListChecks, Layers, Users, Languages],
    extras: ['demoAnnonce', 'demoCours', 'brochurePro', 'album'],
  },
};

const EXTRAS: Record<ExtraKey, { Icon: LucideIcon; href?: string; external?: boolean; full?: boolean }> = {
  album: { Icon: Camera, href: '/nouvel-album' },
  santa: { Icon: Gift }, // ouvre l'inscription (startSantaSignup), plus /pere-noel
  sorties: { Icon: Compass, href: '/sorties' },
  videos: { Icon: Play },
  brochure: { Icon: FileDown, href: '/brochure', external: true },
  brochurePro: { Icon: FileDown, href: '/brochure-pro', external: true },
  demoAg: { Icon: Vote, href: '/demo?voir=assemblee', full: true },
  demoOrga: { Icon: ListChecks, href: '/demo?voir=organisation', full: true },
  demoAnnonce: { Icon: Ticket, href: '/demo?voir=annonce', full: true },
  demoCours: { Icon: Repeat, href: '/demo?voir=cours', full: true },
  contact: { Icon: Mail, href: 'mailto:info@evly.ch', full: true },
};

const TRUST = [['free', HeartHandshake], ['noads', Lock], ['swiss', Mountain], ['apps', Globe]] as const;

// Clés de traduction calculées : le dictionnaire est typé, on passe par une clé « connue » pour le compilateur
const tk = (key: string, opts?: Record<string, unknown>) => t(key as 'landing.hero.title', opts);

// Rangée de pastilles qui défile de côté (téléphone) : la pastille active vient à l'écran, sans faire bouger la page
function usePillRow(active: number) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = ref.current; const pill = row?.children[active] as HTMLElement | undefined;
    if (!row || !pill || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: Math.max(0, pill.offsetLeft - (row.clientWidth - pill.offsetWidth) / 2), behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [active]);
  return ref;
}

function readStored(): Audience | null {
  try {
    const v = localStorage.getItem(STORE_KEY);
    return AUDIENCES.includes(v as Audience) ? (v as Audience) : null;
  } catch { return null; }
}

function Section({ id, children, tone = 'white' }: { id?: string; children: ReactNode; tone?: 'white' | 'soft' }) {
  return (
    <section id={id} className={`scroll-mt-28 md:scroll-mt-16 ${tone === 'soft' ? 'bg-slate-50' : 'bg-white'}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">{children}</div>
    </section>
  );
}

const H2 = ({ children }: { children: ReactNode }) => (
  <Reveal><h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 leading-tight text-center max-w-3xl mx-auto">{children}</h2></Reveal>
);

// ------------------------------------------------------------------------------------------------ Écran du téléphone
/** Écran dessiné d'une fonction : carte de l'événement, jauge qui se remplit, lignes qui arrivent une à une */
function FeatureScreen({ aud, f }: { aud: Audience; f: Feature }) {
  const tone = TONES[aud];
  const base = `landing.aud.${aud}.f.${f.key}`;
  const [filled, setFilled] = useState(reducedMotion());
  useEffect(() => {
    if (reducedMotion()) return;
    const id = setTimeout(() => setFilled(true), 250);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="absolute inset-0 pt-9 px-3 pb-7 flex flex-col gap-2.5 overflow-hidden">
      <div className={`rounded-2xl bg-gradient-to-br ${tone.grad} text-white p-4 shadow-md animate-[landingIn_.35s_ease-out_both]`}>
        <p className="font-serif text-xl font-bold leading-tight">{tk(`${base}.screen`)}</p>
        <p className="mt-1 text-xs font-semibold text-white/85">{tk(`${base}.sub`)}</p>
      </div>
      {f.meter && (
        <div className="rounded-2xl bg-white p-3 shadow-sm animate-[landingIn_.35s_ease-out_both]" style={{ animationDelay: '120ms' }}>
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-600">
            <span className="truncate">{tk(`${base}.meter`)}</span>
            <span className="text-slate-900 font-bold tabular-nums">{f.meter[0]} / {f.meter[1]}</span>
          </div>
          <div className="mt-2 h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div className={`h-full rounded-full ${tone.bg} transition-[width] duration-[1400ms] ease-out`} style={{ width: filled ? `${(f.meter[0] / f.meter[1]) * 100}%` : '4%' }} />
          </div>
        </div>
      )}
      {Array.from({ length: f.rows }, (_, i) => (
        <div key={i} className="rounded-xl bg-white shadow-sm px-3 py-2.5 text-[13px] font-medium text-slate-800 animate-[landingIn_.4s_ease-out_both]"
          style={{ animationDelay: `${300 + i * 260}ms` }}>
          {tk(`${base}.r${i + 1}`)}
        </div>
      ))}
    </div>
  );
}

const FEATURE_MS = 5500;

// ------------------------------------------------------------------------------------------------ Accroche d'un public
/** Accroche d'un public : titre, bouton, et les 4 fonctions phares qui pilotent le téléphone (défilent seules jusqu'au premier toucher) */
function AudienceHero({ aud, signup }: { aud: Audience; signup: ReactNode }) {
  const tone = TONES[aud];
  const conf = AUD[aud];
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(!reducedMotion());
  useEffect(() => {
    if (!auto) return;
    const id = setTimeout(() => setActive(a => (a + 1) % conf.features.length), FEATURE_MS);
    return () => clearTimeout(id);
  }, [active, auto, conf.features.length]);
  const pick = (i: number) => { setAuto(false); setActive(i); };
  const f = conf.features[active];
  const pillRow = usePillRow(active);
  const title = (k: FeatureKey) => tk(`landing.aud.${aud}.f.${k}.title`);
  const text = (k: FeatureKey) => tk(`landing.aud.${aud}.f.${k}.text`);

  const bar = (i: number) => auto && i === active
    ? <span key={`${active}-bar`} className={`absolute left-0 bottom-0 h-0.5 ${tone.bg} animate-[landingBar_linear_both]`} style={{ animationDuration: `${FEATURE_MS}ms` }} />
    : null;

  return (
    <section id="accueil" className={`scroll-mt-28 md:scroll-mt-16 relative overflow-hidden bg-gradient-to-b ${tone.page} via-white to-white`}>
      <div aria-hidden className={`pointer-events-none absolute -top-40 -right-32 w-[560px] h-[560px] rounded-full ${tone.halo} blur-3xl`} />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-12 items-center">
        <div className="min-w-0 text-center lg:text-left animate-[landingIn_.45s_ease-out]">
          <p className={`inline-block text-[11px] sm:text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-white border border-slate-200 shadow-sm ${tone.text}`}>
            {conf.emoji} {tk(`landing.aud.${aud}.kicker`)}
          </p>
          <h1 className="mt-4 font-serif text-4xl sm:text-5xl font-bold leading-[1.08] text-slate-900"><WordReveal key={aud} text={tk(`landing.aud.${aud}.title`)} /></h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">{tk(`landing.aud.${aud}.text`)}</p>
          <div className="mt-7 flex flex-col sm:flex-row justify-center lg:justify-start gap-3">
            {signup}
            <a href={`/demo?voir=${conf.demo}`} className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl border border-slate-300 bg-white text-base font-semibold text-slate-800 hover:bg-slate-50">
              <Sparkles size={18} className={tone.text} />{tk(`landing.aud.${aud}.demo`)}
            </a>
          </div>
          {/* Grand écran : les fonctions en liste, la fonction ouverte détaillée */}
          <ul className="hidden lg:block mt-9 space-y-1.5" role="tablist">
            {conf.features.map(({ key, Icon }, i) => (
              <li key={key}>
                <button role="tab" aria-selected={i === active} onClick={() => pick(i)}
                  className={`relative overflow-hidden w-full text-left flex gap-3 rounded-2xl px-4 py-3 transition-all duration-300 ${i === active ? `bg-white shadow-md ring-2 ${tone.ring}` : 'hover:bg-white/70'}`}>
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${i === active ? `${tone.soft} ${tone.text}` : 'bg-slate-100 text-slate-500'}`}><Icon size={18} /></span>
                  <span className="min-w-0">
                    <span className={`block font-semibold ${i === active ? 'text-slate-900' : 'text-slate-600'}`}>{title(key)}</span>
                    {i === active && <span className="mt-0.5 block text-sm text-slate-600 leading-relaxed animate-[landingIn_.3s_ease-out]">{text(key)}</span>}
                  </span>
                  {bar(i)}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0">
          {/* Téléphone et tablette (2026-12-13, retour de l'utilisateur : écran coupé, texte invisible) : les pastilles au-dessus du
              téléphone, le téléphone réduit et coupé sous son contenu, l'explication juste dessous — tout tient sur un écran */}
          <div ref={pillRow} className="lg:hidden flex gap-2 overflow-x-auto pt-1 pb-3 -mx-4 px-4 snap-x" role="tablist">
            {conf.features.map(({ key, Icon }, i) => (
              <button key={key} role="tab" aria-selected={i === active} onClick={() => pick(i)}
                className={`relative overflow-hidden snap-start flex-shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold border transition-colors ${i === active ? `bg-white ${tone.text} border-transparent shadow-md ring-2 ${tone.ring}` : 'bg-white/70 border-slate-200 text-slate-600'}`}>
                <Icon size={15} />{title(key)}{bar(i)}
              </button>
            ))}
          </div>
          <div className="relative h-[318px] sm:h-[400px] lg:h-[540px] flex justify-center overflow-hidden">
            <PhoneShell className="flex-shrink-0 origin-top scale-[0.8] sm:scale-[0.9] lg:scale-100">
              <FeatureScreen key={`${aud}-${f.key}`} aud={aud} f={f} />
              <div className="absolute bottom-2 inset-x-0 flex justify-center gap-1.5 z-20">
                {conf.features.map((x, i) => <span key={x.key} className={`h-1.5 rounded-full transition-all ${i === active ? `w-5 ${tone.bg}` : 'w-1.5 bg-slate-300'}`} />)}
              </div>
            </PhoneShell>
            <div aria-hidden className="lg:hidden absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white to-white/0" />
          </div>
          <p key={`${aud}-${active}`} className="lg:hidden mt-1 text-center text-[15px] text-slate-700 leading-relaxed animate-[landingIn_.3s_ease-out]">{text(f.key)}</p>
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------------------------------------ Choix du public
function AudienceCards({ onPick, except }: { onPick: (a: Audience) => void; except?: Audience }) {
  const list = AUDIENCES.filter(a => a !== except);
  return (
    <div className={`grid gap-4 ${list.length === 3 ? 'md:grid-cols-3' : 'sm:grid-cols-2 max-w-3xl mx-auto'}`}>
      {list.map((a, i) => (
        <Reveal key={a} delay={i * 90}>
          <Tilt className="h-full">
            <a href={audPath(a)} onClick={e => { e.preventDefault(); onPick(a); }} className="group block h-full w-full text-left rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-xl transition-shadow overflow-hidden">
              <span className={`block h-1.5 bg-gradient-to-r ${TONES[a].grad}`} />
              <span className="block p-6">
                <span className="text-4xl">{AUD[a].emoji}</span>
                <span className="mt-3 block font-serif text-2xl font-bold text-slate-900">{tk(`landing.aud.cards.${a}.title`)}</span>
                <span className="mt-1.5 block text-sm text-slate-600 leading-relaxed">{tk(`landing.aud.cards.${a}.hint`)}</span>
                <span className={`mt-4 inline-flex items-center gap-1.5 text-sm font-bold ${TONES[a].text}`}>
                  {tk('landing.aud.seeAll')}<ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </span>
              </span>
            </a>
          </Tilt>
        </Reveal>
      ))}
    </div>
  );
}

/** Sélecteur de l'en-tête : toujours visible, pour passer d'un public à l'autre */
function AudienceSwitch({ aud, onPick, dark = true }: { aud: Audience | null; onPick: (a: Audience) => void; dark?: boolean }) {
  return (
    <div role="tablist" aria-label={tk('landing.aud.switchLabel')} className={`flex rounded-xl p-1 gap-1 ${dark ? 'bg-white/10' : 'bg-slate-100'}`}>
      {AUDIENCES.map(a => (
        <a key={a} href={audPath(a)} role="tab" aria-selected={aud === a} onClick={e => { e.preventDefault(); onPick(a); }}
          className={`flex-1 text-center whitespace-nowrap rounded-lg px-2.5 sm:px-3 py-1.5 text-[12px] sm:text-sm font-semibold transition-colors ${aud === a ? 'bg-white text-slate-900 shadow' : 'text-slate-300 hover:text-white hover:bg-white/10'}`}>
          {tk(`landing.aud.short.${a}`)}
        </a>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ Blocs communs
function Steps() {
  return (
    <div className="mt-10 grid md:grid-cols-3 gap-4 relative">
      <div aria-hidden className="hidden md:block absolute top-8 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-orange-300 via-indigo-300 to-emerald-300" />
      {(['s1', 's2', 's3'] as const).map((k, i) => (
        <Reveal key={k} delay={i * 120}>
          <div className="relative text-center px-4">
            <span className="relative mx-auto w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-md flex items-center justify-center font-serif text-2xl font-bold text-indigo-600">{i + 1}</span>
            <p className="mt-4 font-bold text-slate-900">{t(`landing.aud.steps.${k}.t`)}</p>
            <p className="mt-1 text-sm text-slate-600">{t(`landing.aud.steps.${k}.x`)}</p>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

function Trust() {
  return (
    <section id="confiance" className="scroll-mt-28 md:scroll-mt-16 bg-[#0f172a] text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
        <Reveal><h2 className="font-serif text-3xl sm:text-4xl font-bold leading-tight text-center">{t('landing.aud.trust.title')}</h2></Reveal>
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {TRUST.map(([key, Icon], i) => (
            <Reveal key={key} delay={i * 90}><div className="h-full rounded-2xl bg-white/5 border border-white/10 p-5">
              <Icon size={24} className="text-orange-400" />
              <p className="mt-3 font-bold">{t(`landing.aud.trust.${key}.t`)}</p>
              <p className="mt-1 text-sm text-slate-300">{t(`landing.aud.trust.${key}.x`)}</p>
            </div></Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq({ base }: { base: string }) {
  return (
    <div className="mt-8 max-w-3xl mx-auto divide-y divide-slate-200 rounded-2xl bg-white border border-slate-200">
      {['1', '2', '3', '4', '5'].map(n => (
        <details key={n} className="group p-5">
          <summary className="cursor-pointer list-none flex items-center justify-between gap-3 font-semibold text-slate-900">
            {tk(`${base}.q${n}`)}<span className="text-slate-400 group-open:rotate-45 transition-transform text-xl leading-none">+</span>
          </summary>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">{tk(`${base}.a${n}`)}</p>
        </details>
      ))}
    </div>
  );
}

function VideosModal({ onClose }: { onClose: () => void }) {
  const [playing, setPlaying] = useState<HelpVideo | null>(null);
  const lang = helpLang();
  const durations = HELP_AVAILABLE[lang] ?? {};
  const list = HELP_VIDEOS.filter(n => durations[n]);
  return (
    <Modal title={t('landing.aud.extra.videos.t')} onClose={onClose} wide>
      {lang !== currentLang() && <p className="-mt-2 mb-3 text-xs text-slate-500">{t('landing.videos.frenchOnly')}</p>}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {list.map(n => (
          <button key={n} onClick={() => setPlaying(n)} className="group text-left">
            <span className="relative block aspect-[3/4] rounded-xl overflow-hidden bg-slate-900">
              <img src={helpPosterUrl(lang, n)} alt="" loading="lazy" className="w-full h-full object-cover object-top" />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="w-10 h-10 rounded-full bg-white/90 text-indigo-600 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform"><Play size={18} className="ml-0.5" /></span>
              </span>
            </span>
            <span className="mt-1.5 block text-sm font-semibold text-slate-900">{t(`ui.help.v${n}` as 'ui.help.v1')}</span>
          </button>
        ))}
      </div>
      {playing && <HelpPlayer lang={lang} n={playing} onClose={() => setPlaying(null)} />}
    </Modal>
  );
}

function Extras({ aud, onVideos }: { aud: Audience; onVideos: () => void }) {
  const navigate = useNavigate();
  const cls = 'group h-full flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-300 hover:shadow-md transition-shadow text-left w-full';
  return (
    <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {AUD[aud].extras.map((key, i) => {
        const { Icon, href, external, full } = EXTRAS[key];
        const body = (
          <>
            <span className={`w-11 h-11 rounded-xl ${TONES[aud].soft} ${TONES[aud].text} flex items-center justify-center flex-shrink-0`}><Icon size={22} /></span>
            <span className="min-w-0">
              <span className="block font-bold text-slate-900 group-hover:text-indigo-700">{t(`landing.aud.extra.${key}.t`)}</span>
              <span className="mt-1 block text-sm text-slate-600 leading-snug">{t(`landing.aud.extra.${key}.x`)}</span>
            </span>
          </>
        );
        const el = key === 'santa' ? <button onClick={() => startSantaSignup(navigate)} className={cls}>{body}</button>
          : !href ? <button onClick={onVideos} className={cls}>{body}</button>
          : external ? <a href={siteUrl(href)} target="_blank" rel="noopener" className={cls}>{body}</a>
          : full ? <a href={href} className={cls}>{body}</a>
          : <Link to={href} className={cls}>{body}</Link>;
        return <Reveal key={key} delay={i * 70} className="h-full">{el}</Reveal>;
      })}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ Mode Organisation
// 2026-12-13 (demande de l'utilisateur) : section « Mode Organisation » pour les associations et les professionnels — rôles et droits,
// équipes et direction, « Pour qui ? », cockpit. Fenêtre dessinée, 4 vues qui défilent seules jusqu'au premier toucher ; le tableau des
// droits se règle en touchant les cases (rien n'est enregistré). Mode activé à la main (User.canCreateOrganisation) : demande par email.
const ORG_TABS = [['roles', Users], ['teams', Network], ['publish', Megaphone], ['cockpit', ListChecks]] as const;
type OrgTab = typeof ORG_TABS[number][0];
const RIGHTS = ['create', 'chat', 'money', 'members', 'announce'] as const;
const START_MATRIX = [[1, 1, 0], [1, 1, 1], [1, 0, 0], [1, 1, 0], [1, 0, 0]];
const ORG_MS = 6000;
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

function OrgView({ aud, tab, matrix, onToggle }: { aud: 'clubs' | 'pros'; tab: OrgTab; matrix: number[][]; onToggle: (r: number, c: number) => void }) {
  const o = (k: string, opts?: Record<string, unknown>) => tk(`landing.aud.${aud}.org.${k}`, opts);
  const tone = TONES[aud];
  const anim = (i: number) => ({ className: 'animate-[landingIn_.4s_ease-out_both]', style: { animationDelay: `${i * 120}ms` } });
  if (tab === 'roles') {
    const cols = [t('landing.aud.org.direction'), o('lead'), o('member')];
    return (
      <div>
        <table className="w-full text-sm">
          <thead>
            <tr><th />{cols.map(c => <th key={c} className="pb-2 px-1 text-[11px] sm:text-xs font-bold uppercase tracking-wide text-slate-500 text-center">{c}</th>)}</tr>
          </thead>
          <tbody>
            {RIGHTS.map((r, ri) => (
              <tr key={r} {...anim(ri)} className={`border-t border-slate-100 ${anim(ri).className}`}>
                <td className="py-2 pr-2 font-medium text-slate-700 text-[13px] sm:text-sm">{t(`landing.aud.org.rights.${r}`)}</td>
                {cols.map((c, ci) => (
                  <td key={c} className="py-1.5 text-center">
                    <button onClick={() => onToggle(ri, ci)} aria-pressed={!!matrix[ri][ci]} aria-label={`${t(`landing.aud.org.rights.${r}`)} · ${c}`}
                      className={`w-8 h-8 rounded-lg inline-flex items-center justify-center text-sm font-bold transition-all active:scale-90 ${matrix[ri][ci] ? `${tone.bg} text-white shadow-sm` : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>
                      {matrix[ri][ci] ? '✓' : '–'}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-center text-xs font-semibold text-slate-500">👆 {t('landing.aud.org.matrixHint')}</p>
      </div>
    );
  }
  if (tab === 'teams') {
    const teams = [[o('team1'), 18, o('n1')], [o('team2'), 24, o('n2')], [o('team3'), 11, '']] as const;
    return (
      <div className="flex flex-col items-center">
        <div {...anim(0)} className={`${anim(0).className} rounded-xl bg-gradient-to-br ${tone.grad} text-white font-serif font-bold px-5 py-2.5 shadow-md`}>{o('name')}</div>
        <span className="w-px h-4 bg-slate-300" />
        <div {...anim(1)} className={`${anim(1).className} rounded-xl bg-slate-900 text-white text-sm font-semibold px-4 py-2`}>👑 {t('landing.aud.org.direction')}</div>
        <span className="w-px h-4 bg-slate-300" />
        <div className="w-full grid grid-cols-3 gap-2 border-t border-slate-300 pt-4">
          {teams.map(([name, n, lead], i) => (
            <div key={name} {...anim(i + 2)} className={`${anim(i + 2).className} rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm`}>
              <p className="font-bold text-slate-900 text-[13px] leading-tight">{name}</p>
              <p className="mt-1 text-[11px] text-slate-500">{t('landing.aud.org.members', { count: n })}</p>
              <p className={`mt-1.5 text-[11px] font-semibold leading-tight ${lead ? 'text-slate-700' : 'text-amber-600'}`}>{lead ? `${cap(o('lead'))} : ${lead}` : `⚠️ ${t('landing.aud.org.noLead', { role: o('lead') })}`}</p>
            </div>
          ))}
        </div>
        <div {...anim(5)} className={`${anim(5).className} mt-3 w-full rounded-xl border-2 border-dashed ${tone.border} ${tone.soft} px-3 py-2 text-[12px] font-semibold ${tone.text}`}>
          🔄 {o('autoGroup')} · {t('landing.aud.org.auto')}
        </div>
      </div>
    );
  }
  if (tab === 'publish') {
    const chips = [[o('team1'), true], [o('team2'), true], [o('team3'), false], [o('autoGroup'), true]] as const;
    return (
      <div className="space-y-3">
        <div {...anim(0)} className={`${anim(0).className} rounded-xl bg-gradient-to-br ${tone.grad} text-white p-3.5 shadow-md`}>
          <p className="font-serif font-bold text-lg leading-tight">{o('publishItem')}</p>
        </div>
        <p {...anim(1)} className={`${anim(1).className} text-xs font-bold uppercase tracking-wide text-slate-500`}>{t('landing.aud.org.publishTo')}</p>
        <div className="flex flex-wrap gap-2">
          {chips.map(([c, on], i) => (
            <span key={c} {...anim(i + 2)} className={`${anim(i + 2).className} rounded-full px-3 py-1.5 text-[13px] font-semibold border ${on ? `${tone.bg} border-transparent text-white` : 'bg-white border-slate-200 text-slate-500'}`}>{on ? '✓ ' : ''}{c}</span>
          ))}
        </div>
        <div {...anim(6)} className={`${anim(6).className} rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold px-3 py-2.5`}>
          📣 {t('landing.aud.org.publishSent', { n: 47 })}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <p {...anim(0)} className={`${anim(0).className} text-xs font-bold uppercase tracking-wide text-slate-500`}>{t('landing.aud.org.cockpitTitle')}</p>
      {(['c1', 'c2', 'c3', 'c4'] as const).map((k, i) => (
        <div key={k} {...anim(i + 1)} className={`${anim(i + 1).className} flex items-center gap-2.5 rounded-xl bg-white border border-slate-200 shadow-sm px-3 py-2.5 text-[13px] font-medium text-slate-800`}>
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${i === 1 ? 'bg-amber-500' : i === 2 ? 'bg-rose-500' : tone.bg}`} />{o(k)}
        </div>
      ))}
      <div {...anim(5)} className={`${anim(5).className} pt-2 grid grid-cols-7 gap-1`}>
        {[3, 0, 1, 0, 2, 4, 1].map((n, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <div className="w-full h-12 rounded-md bg-slate-100 flex items-end overflow-hidden"><div className={`w-full ${tone.bg} opacity-80`} style={{ height: `${n * 25}%` }} /></div>
          </div>
        ))}
      </div>
      <p {...anim(6)} className={`${anim(6).className} text-[11px] text-slate-500 text-center`}>📬 {t('landing.aud.org.digest')}</p>
    </div>
  );
}

function OrgSection({ aud }: { aud: 'clubs' | 'pros' }) {
  const tone = TONES[aud];
  const [ref, seen] = useInView<HTMLDivElement>();
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(!reducedMotion());
  const [matrix, setMatrix] = useState(START_MATRIX);
  const pillRow = usePillRow(active);
  useEffect(() => {
    if (!auto || !seen) return;
    const id = setTimeout(() => setActive(a => (a + 1) % ORG_TABS.length), ORG_MS);
    return () => clearTimeout(id);
  }, [active, auto, seen]);
  const pick = (i: number) => { setAuto(false); setActive(i); };
  const toggle = (r: number, c: number) => { setAuto(false); setMatrix(m => m.map((row, ri) => ri === r ? row.map((v, ci) => ci === c ? 1 - v : v) : row)); };
  const tab = ORG_TABS[active][0];
  return (
    <Section id="organisation">
      {/* Téléphone : titre, fenêtre, puis les onglets ; grand écran : titre et onglets à gauche, fenêtre à droite */}
      <div ref={ref} className="grid grid-cols-1 lg:grid-cols-[1fr_1.05fr] gap-x-14 gap-y-6">
        <div className="min-w-0 lg:col-start-1 lg:self-end">
          <Reveal>
            <p className={`text-sm font-bold uppercase tracking-wider ${tone.text}`}>🏢 {t('landing.aud.org.kicker')}</p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">{tk(`landing.aud.${aud}.org.title`)}</h2>
            <p className="mt-4 text-slate-600 text-base sm:text-lg leading-relaxed">{tk(`landing.aud.${aud}.org.text`)}</p>
          </Reveal>
        </div>
        <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-3 lg:self-center">
          {/* Téléphone (2026-12-13, comme l'accroche) : pastilles au-dessus, fenêtre de hauteur fixe coupée en bas, explication dessous */}
          <div ref={pillRow} className="lg:hidden flex gap-2 overflow-x-auto pt-1 pb-3 -mx-4 px-4 snap-x" role="tablist">
            {ORG_TABS.map(([key, Icon], i) => (
              <button key={key} role="tab" aria-selected={i === active} onClick={() => pick(i)}
                className={`relative overflow-hidden snap-start flex-shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold border transition-colors ${i === active ? `bg-white ${tone.text} border-transparent shadow-md ring-2 ${tone.ring}` : 'bg-white border-slate-200 text-slate-600'}`}>
                <Icon size={15} />{t(`landing.aud.org.tabs.${key}.t`)}
                {auto && seen && i === active && <span key={`${active}-pill`} className={`absolute left-0 bottom-0 h-0.5 ${tone.bg} animate-[landingBar_linear_both]`} style={{ animationDuration: `${ORG_MS}ms` }} />}
              </button>
            ))}
          </div>
          <div className="relative">
          <Tilt>
            <div className="rounded-3xl bg-white border border-slate-200 shadow-2xl shadow-slate-900/10 overflow-hidden">
              <div className="flex items-center gap-1.5 px-4 py-3 bg-slate-50 border-b border-slate-200">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-300" /><span className="w-2.5 h-2.5 rounded-full bg-amber-300" /><span className="w-2.5 h-2.5 rounded-full bg-emerald-300" />
                <span className="ml-3 text-xs font-semibold text-slate-500 truncate">{tk(`landing.aud.${aud}.org.name`)} · {t(`landing.aud.org.tabs.${tab}.t`)}</span>
              </div>
              <div key={tab} className="p-4 sm:p-6 h-[270px] sm:h-[330px] lg:h-auto lg:min-h-[330px] overflow-hidden lg:overflow-visible">
                <OrgView aud={aud} tab={tab} matrix={matrix} onToggle={toggle} />
              </div>
            </div>
          </Tilt>
          <div aria-hidden className="lg:hidden pointer-events-none absolute inset-x-px bottom-px h-12 rounded-b-3xl bg-gradient-to-t from-white to-white/0" />
          </div>
          <p key={`org-${active}`} className="lg:hidden mt-3 text-center text-[15px] text-slate-700 leading-relaxed animate-[landingIn_.3s_ease-out]">{t(`landing.aud.org.tabs.${tab}.x`)}</p>
        </div>
        <div className="hidden lg:block min-w-0 lg:col-start-1 lg:self-start">
          <ul className="space-y-1.5" role="tablist">
            {ORG_TABS.map(([key, Icon], i) => (
              <li key={key}>
                <button role="tab" aria-selected={i === active} onClick={() => pick(i)}
                  className={`relative overflow-hidden w-full text-left flex gap-3 rounded-2xl px-4 py-3 transition-all duration-300 ${i === active ? `bg-white shadow-md ring-2 ${tone.ring}` : 'hover:bg-slate-50'}`}>
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${i === active ? `${tone.soft} ${tone.text}` : 'bg-slate-100 text-slate-500'}`}><Icon size={18} /></span>
                  <span className="min-w-0">
                    <span className={`block font-semibold ${i === active ? 'text-slate-900' : 'text-slate-600'}`}>{t(`landing.aud.org.tabs.${key}.t`)}</span>
                    {i === active && <span className="mt-0.5 block text-sm text-slate-600 leading-relaxed animate-[landingIn_.3s_ease-out]">{t(`landing.aud.org.tabs.${key}.x`)}</span>}
                  </span>
                  {auto && seen && i === active && <span key={`${active}-bar`} className={`absolute left-0 bottom-0 h-0.5 ${tone.bg} animate-[landingBar_linear_both]`} style={{ animationDuration: `${ORG_MS}ms` }} />}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 lg:col-start-1">
          <p className="text-sm text-slate-600 leading-relaxed">{t('landing.aud.org.admins')}</p>
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <a href="mailto:info@evly.ch" className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl border-2 ${tone.border} ${tone.text} bg-white px-5 py-3 text-sm font-bold hover:bg-slate-50`}>
              <Mail size={16} />{t('landing.aud.org.cta')}
            </a>
            <span className="text-xs text-slate-500">{t('landing.aud.org.note')}</span>
          </div>
        </div>
      </div>
    </Section>
  );
}

// Secret Santa de saison (6 nov. → 25 déc.), pour « Amis et famille » seulement : tout se fait dans l'app, avec un compte
// (2026-12-13 : « Comment ça marche » vers /pere-noel retiré, un seul bouton qui ouvre l'inscription)
// Secret Santa : seulement avec un compte. Inscription, puis le tableau de bord ouvre la création (lib/newPlanIntent.ts)
function startSantaSignup(navigate: (to: string) => void) {
  countStep('funnel_cta_santa');
  requestNewPlan('pere_noel');
  navigate('/auth?mode=inscription&redirect=/dashboard');
}

function SantaHighlight() {
  const navigate = useNavigate();
  const organize = () => startSantaSignup(navigate);
  const buttons = (
    <div className="flex flex-col sm:flex-row sm:flex-wrap justify-center gap-3">
      <button onClick={organize} className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-red-600 text-white font-semibold px-6 py-3.5 shadow-lg shadow-black/30 hover:bg-red-500">
        <Gift size={18} />{t('landing.santa.cta')}<ArrowRight size={18} />
      </button>
    </div>
  );
  // Version courte (2026-12-13, demande de l'utilisateur : les écrans de téléphone n'apportaient pas grand-chose) : les 5 étapes en liste
  const steps = [['s1', CalendarPlus], ['s2', ListChecks], ['s3', Shuffle], ['s4', MessageCircle], ['s5', PartyPopper]] as const;
  return (
    <section id="secret-santa" className="scroll-mt-28 md:scroll-mt-16 relative overflow-hidden bg-[#3b0d0c] text-white">
      <div aria-hidden className="absolute inset-x-0 top-0 h-[480px] bg-gradient-to-b from-[#0b1d3a] to-[#3b0d0c]" />
      <Snowfall />
      <Garland />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="max-w-3xl mx-auto text-center">
          <p className="inline-block text-[11px] sm:text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 border border-white/15 text-rose-100">{t('landing.santa.badge')}</p>
          <h2 className="mt-4 font-serif text-3xl sm:text-5xl font-bold leading-tight">{t('landing.santa.title')}</h2>
          <p className="mt-4 text-rose-50/85 leading-relaxed text-base sm:text-lg">{t('landing.santa.text')}</p>
        </div>
        <ol className="mt-8 sm:mt-10 grid gap-2.5 sm:gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map(([k, Icon], i) => (
            <li key={k} className="flex items-center sm:items-start lg:flex-col gap-3 rounded-2xl bg-white/[0.07] border border-white/10 px-4 py-3 sm:p-4">
              <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-red-600 flex items-center justify-center flex-shrink-0"><Icon size={18} /></span>
              <span className="min-w-0">
                <span className="block font-semibold">{i + 1}. {t(`landing.santaStory.${k}.title`)}</span>
                {/* Téléphone : le titre seul, pour rester court */}
                <span className="hidden sm:block mt-1 text-sm text-rose-50/75 leading-relaxed">{t(`landing.santaStory.${k}.text`)}</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-9">{buttons}</div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------------------------------------ Page
export function LandingPage({ audience }: { audience?: Audience }) {
  const navigate = useNavigate();
  const [stored] = useState(readStored);
  const aud: Audience | null = audience ?? stored;
  const [videos, setVideos] = useState(false);
  const [sticky, setSticky] = useState(false);

  // Titre et description de la page, par public (pour Google et le partage)
  useEffect(() => {
    countStep('home', 'visit');
    const before = document.title;
    const meta = document.querySelector('meta[name="description"]');
    const beforeMeta = meta?.getAttribute('content') ?? null;
    document.title = aud ? tk(`landing.aud.${aud}.pageTitle`) : t('landing.pageTitle');
    meta?.setAttribute('content', aud ? tk(`landing.aud.${aud}.meta`) : t('landing.metaDescription'));
    if (aud) countStep(`home_${aud}` as ClientFunnelStep, 'visit');
    return () => { document.title = before; if (meta && beforeMeta !== null) meta.setAttribute('content', beforeMeta); };
  }, [aud]);

  // Téléphone : bouton « Créer mon compte » collé en bas une fois l'accroche passée, jusqu'au dernier appel
  useEffect(() => {
    const onScroll = () => {
      const end = document.documentElement.scrollHeight - window.innerHeight - 700;
      // Pas sur l'histoire du Secret Santa : le bouton cachait le texte des étapes (et la section a ses propres boutons)
      const santa = document.getElementById('secret-santa')?.getBoundingClientRect();
      const overSanta = !!santa && santa.top < window.innerHeight && santa.bottom > 0;
      setSticky(window.scrollY > 520 && window.scrollY < end && !overSanta);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [aud]);

  const pick = (a: Audience) => {
    try { localStorage.setItem(STORE_KEY, a); } catch { /* stockage indisponible */ }
    if (a !== aud || !audience) navigate(audPath(a));
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  };

  const onSignup = () => {
    countStep('funnel_cta_home');
    if (aud) countStep(`funnel_cta_home_${aud}` as ClientFunnelStep);
  };
  const signupButton = (big = false, full = false) => (
    <Link to={signupUrl} onClick={onSignup}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-indigo-600 text-white font-semibold shadow-lg shadow-indigo-900/30 hover:bg-indigo-500 transition-colors ${big ? 'px-7 py-4 text-base' : 'px-6 py-3.5 text-sm sm:text-base'} ${full ? 'w-full' : ''}`}>
      {t('landing.hero.cta')}<ArrowRight size={18} />
    </Link>
  );
  const stores = (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <a href={APP_STORE_URL} target="_blank" rel="noopener" className="hover:opacity-85"><img src={`/badges/app-store-${currentLang()}.svg`} alt="App Store" className="h-11 w-auto" /></a>
      <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener" className="hover:opacity-85"><img src={`/badges/google-play-${currentLang()}.png`} alt="Google Play" className="h-[52px] w-auto" /></a>
    </div>
  );

  const navSections = useMemo(() => (aud
    ? [['accueil', 'hero'], ['plus', 'features'], ...(aud === 'friends' ? [] : [['organisation', 'organisation']]), ['etapes', 'story'], ['confiance', 'trust'], ['questions', 'faq']]
    : [['accueil', 'hero'], ['choisir', 'audiences'], ['etapes', 'story'], ['confiance', 'trust'], ['questions', 'faq']]
  ).map(([id, label]) => ({ id, label: tk(`landing.fx.nav.${label}`) })), [aud]);

  return (
    <div className="min-h-screen bg-white text-slate-800">
      <style>{`@keyframes landingIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @keyframes landingFloat { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-18px) } }
        @keyframes landingPulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(5,150,105,.5) } 50% { box-shadow: 0 0 0 8px rgba(5,150,105,0) } }
        @keyframes landingConfetti { from { opacity: 1; transform: translate(0,0) rotate(0) } to { opacity: 0; transform: translate(var(--dx), var(--dy)) rotate(var(--r)) } }
        @keyframes landingBar { from { width: 0 } to { width: 100% } }
        html { scroll-behavior: smooth } @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto } }`}</style>
      <SideNav key={aud ?? 'none'} sections={navSections} />

      {/* En-tête : le choix du public toujours à portée (au centre sur grand écran, sur une 2e ligne sur téléphone) */}
      <header className="sticky top-0 z-30 bg-[#0f172a]/95 backdrop-blur border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3">
          <Link to={audPath(null)} aria-label="EvLY" className="flex items-center gap-3 flex-shrink-0">
            <LogoFull iconSize={26} />
            <span className="hidden xl:block text-[10px] font-extrabold tracking-[0.2em] text-orange-400 leading-tight">EVENTS LINKED<br />TO YOU</span>
          </Link>
          <div className="hidden md:block mx-auto"><AudienceSwitch aud={aud} onPick={pick} /></div>
          <div className="ml-auto md:ml-0 flex items-center gap-2 sm:gap-3">
            <div className="hidden lg:block text-white"><LanguagePicker compact /></div>
            <Link to="/auth" className="text-sm font-semibold text-slate-200 hover:text-white px-2 py-2 whitespace-nowrap">{t('landing.nav.login')}</Link>
            <Link to={signupUrl} onClick={onSignup} className="hidden sm:inline-flex whitespace-nowrap rounded-xl bg-indigo-600 text-white text-sm font-semibold px-4 py-2 hover:bg-indigo-500">{t('landing.nav.signup')}</Link>
          </div>
        </div>
        <div className="md:hidden h-12 px-3 flex items-center"><div className="w-full"><AudienceSwitch aud={aud} onPick={pick} /></div></div>
      </header>

      {aud ? (
        <div key={aud} className="animate-[landingIn_.4s_ease-out]">
          <AudienceHero aud={aud} signup={<Magnetic>{signupButton(true)}</Magnetic>} />

          {aud === 'friends' && santaSeason() && <SantaHighlight />}

          {/* Les autres fonctions de ce public, en bref */}
          <Section id="plus" tone="soft">
            <H2>{t('landing.aud.features')}</H2>
            <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {AUD[aud].more.map((Icon, i) => (
                <Reveal key={i} delay={i * 60} className="h-full">
                  <div className="h-full flex gap-4 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
                    <span className={`w-11 h-11 rounded-xl ${TONES[aud].soft} ${TONES[aud].text} flex items-center justify-center flex-shrink-0`}><Icon size={22} /></span>
                    <span>
                      <span className="block font-bold text-slate-900">{tk(`landing.aud.${aud}.more.m${i + 1}.t`)}</span>
                      <span className="mt-1 block text-sm text-slate-600 leading-snug">{tk(`landing.aud.${aud}.more.m${i + 1}.x`)}</span>
                    </span>
                  </div>
                </Reveal>
              ))}
            </div>
          </Section>

          {aud !== 'friends' && <OrgSection aud={aud} />}

          <Section id="etapes">
            <H2>{t('landing.aud.steps.title')}</H2>
            <Steps />
            <h3 className="mt-16 text-center text-sm font-bold uppercase tracking-wider text-slate-500">{t('landing.aud.seeAll')}</h3>
            <Extras aud={aud} onVideos={() => setVideos(true)} />
          </Section>

          <Trust />

          <Section id="questions" tone="soft">
            <H2>{t('landing.faq.title')}</H2>
            <Faq base={`landing.aud.${aud}.faq`} />
          </Section>

          <section className="bg-[radial-gradient(circle_at_50%_100%,#7c2d12_0%,rgba(15,23,42,0)_60%)] bg-[#0f172a] text-white">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-16 sm:pt-20 pb-10 text-center">
              <h2 className="font-serif text-3xl sm:text-5xl font-bold leading-tight">{tk(`landing.aud.${aud}.finalTitle`)}</h2>
              <p className="mt-4 text-slate-300">{tk(`landing.aud.${aud}.finalText`)}</p>
              <div className="mt-8 flex justify-center"><Magnetic>{signupButton(true)}</Magnetic></div>
              <div className="mt-6">{stores}</div>
            </div>
          </section>
          {/* Passer à un autre public sans remonter */}
          <section className="bg-slate-50">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
              <p className="text-center text-sm font-bold uppercase tracking-wider text-slate-500 mb-6">{t('landing.aud.alsoFor')}</p>
              <AudienceCards onPick={pick} except={aud} />
            </div>
          </section>
        </div>
      ) : (
        <>
          {/* Accroche commune, puis le choix du public tout de suite dessous */}
          <section id="accueil" className="scroll-mt-28 md:scroll-mt-16 relative overflow-hidden bg-gradient-to-b from-orange-50 via-white to-white">
            <div aria-hidden className="pointer-events-none absolute -top-40 -right-32 w-[560px] h-[560px] rounded-full bg-orange-200/50 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-40 w-[520px] h-[520px] rounded-full bg-indigo-100/60 blur-3xl" />
            <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 grid lg:grid-cols-[1.1fr_1fr] gap-12 items-center">
              <div className="text-center">
                <p className="inline-block text-[11px] sm:text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-white border border-orange-200 text-orange-700 shadow-sm">{t('landing.hero.kicker')}</p>
                <h1 className="mt-5 font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.05] text-slate-900"><WordReveal text={t('landing.hero.title')} /></h1>
                <p className="mt-5 text-lg sm:text-xl text-slate-700 leading-snug">
                  {t('landing.fx.rotPrefix')}
                  <span className="block mt-1 h-[1.3em] text-2xl sm:text-3xl whitespace-nowrap">
                    <RotatingWords className="font-bold text-orange-600" words={(['rot1', 'rot2', 'rot3', 'rot4', 'rot5'] as const).map(k => t(`landing.fx.${k}`))} />
                  </span>
                </p>
                <div className="mt-8 flex justify-center"><Magnetic>{signupButton(true)}</Magnetic></div>
                {/* Le choix du public tout de suite, sans défiler */}
                <p className="mt-8 text-sm font-semibold text-slate-500">{t('landing.aud.chooseTitle')}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {AUDIENCES.map(a => (
                    <a key={a} href={audPath(a)} onClick={e => { e.preventDefault(); pick(a); }}
                      className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 shadow-sm px-4 py-2.5 text-sm font-semibold text-slate-800 hover:shadow-md hover:-translate-y-0.5 transition-all">
                      <span className="text-lg leading-none">{AUD[a].emoji}</span>{tk(`landing.aud.cards.${a}.title`)}
                    </a>
                  ))}
                </div>
              </div>
              <HeroPhone />
            </div>
          </section>

          <Section id="choisir" tone="soft">
            <H2>{t('landing.aud.chooseTitle')}</H2>
            <p className="mt-3 text-center text-slate-600 max-w-2xl mx-auto">{t('landing.aud.chooseText')}</p>
            <div className="mt-10"><AudienceCards onPick={pick} /></div>
          </Section>

          <Section id="etapes">
            <H2>{t('landing.aud.steps.title')}</H2>
            <Steps />
          </Section>

          <Trust />

          <Section id="questions" tone="soft">
            <H2>{t('landing.faq.title')}</H2>
            <Faq base="landing.aud.neutral.faq" />
          </Section>

          <section className="bg-[radial-gradient(circle_at_50%_100%,#7c2d12_0%,rgba(15,23,42,0)_60%)] bg-[#0f172a] text-white">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-20 text-center">
              <h2 className="font-serif text-3xl sm:text-5xl font-bold leading-tight">{t('landing.aud.neutral.finalTitle')}</h2>
              <p className="mt-4 text-slate-300">{t('landing.aud.neutral.finalText')}</p>
              <div className="mt-8 flex justify-center"><Magnetic>{signupButton(true)}</Magnetic></div>
              <div className="mt-6">{stores}</div>
            </div>
          </section>
        </>
      )}

      {/* Pied de page */}
      <footer className="bg-[#0b1220] text-slate-400 text-sm pb-20 sm:pb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row gap-6 md:items-center md:justify-between">
          <div className="space-y-2">
            <LogoFull iconSize={22} />
            <p className="text-xs">{t('landing.footer.made')}</p>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            {AUDIENCES.map(a => <a key={a} href={audPath(a)} onClick={e => { e.preventDefault(); pick(a); }} className="hover:text-white">{tk(`landing.aud.cards.${a}.title`)}</a>)}
            <Link to="/sorties" className="hover:text-white">{t('landing.nav.discover')}</Link>
            <Link to="/demo" className="hover:text-white">{t('landing.nav.demo')}</Link>
            <a href={siteUrl('/brochure')} target="_blank" rel="noopener" className="hover:text-white">{t('landing.footer.brochure')}</a>
            <a href={siteUrl('/brochure-pro')} target="_blank" rel="noopener" className="hover:text-white">{t('landing.footer.brochurePro')}</a>
            <Link to="/confidentialite" className="hover:text-white">{t('landing.footer.privacy')}</Link>
            <Link to="/mentions-legales" className="hover:text-white">{t('legal.notice.title')}</Link>
            <Link to="/supprimer-mon-compte" className="hover:text-white">{t('landing.footer.deleteAccount')}</Link>
            <Link to="/securite-enfants" className="hover:text-white">{t('landing.footer.childSafety')}</Link>
            <a href="mailto:info@evly.ch" className="hover:text-white">{t('landing.footer.contact')}</a>
          </nav>
          <div className="lg:hidden"><LanguagePicker compact /></div>
        </div>
        {/* Cette page dans les autres langues : vrais liens (Google les suit), le choix est retenu comme avec le sélecteur */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-8 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {LANGUAGES.map(l => (
            <a key={l.code} href={landingPath(l.code, aud)} hrefLang={l.code} lang={l.code} aria-current={l.code === currentLang() ? 'page' : undefined}
              onClick={e => { e.preventDefault(); setLanguage(l.code); }}
              className={l.code === currentLang() ? 'text-white font-semibold' : 'hover:text-white'}>{l.label}</a>
          ))}
        </div>
      </footer>

      {/* Téléphone : « Créer mon compte » toujours à portée de pouce */}
      <div aria-hidden={!sticky} className={`sm:hidden fixed bottom-0 inset-x-0 z-40 px-4 pt-3 bg-white/95 backdrop-blur border-t border-slate-200 transition-transform duration-300 ${sticky ? 'translate-y-0' : 'translate-y-full'}`}
        style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
        {signupButton(false, true)}
      </div>

      {videos && <VideosModal onClose={() => setVideos(false)} />}
    </div>
  );
}
