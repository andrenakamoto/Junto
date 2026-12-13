import { useEffect, useState } from 'react';
import { Car, Copy, MapPin, MessageCircle, Receipt, ShoppingBasket } from 'lucide-react';
import { t } from '../../i18n';
import { Confetti, PhoneShell, StickyStory, reducedMotion, useInView } from './LandingFx';

// Téléphones dessinés du site d'accueil (2026-12-01, demande de l'utilisateur : l'accroche et « En bref » ; le Secret Santa en téléphone a été retiré le 2026-12-13 comme
// « Comment ça marche », avec le téléphone qui montre l'app). Rien n'est une capture : tout est dessiné, dans les 4 langues.

const PEOPLE = [['Emma', 'in'], ['Noah', 'in'], ['Julie', 'in'], ['Tom', 'maybe'], ['Léa', 'in']] as const;

const Avatar = ({ name, tone = 'bg-indigo-100 text-indigo-700', size = 'w-8 h-8 text-sm' }: { name: string; tone?: string; size?: string }) => (
  <span className={`${size} ${tone} rounded-full font-bold flex items-center justify-center flex-shrink-0`}>{name[0]}</span>
);

// ------------------------------------------------------------------------------------------------ Accroche
type HeroPhase = 'lock' | 'answers' | 'event';

/** Téléphone de l'accroche : l'invitation arrive (écran verrouillé), les réponses tombent, le visiteur touche « Je suis in »,
 *  puis l'événement complet (qui apporte quoi, voiture, chat). Des bulles flottent autour sur grand écran. */
export function HeroPhone() {
  const [phase, setPhase] = useState<HeroPhase>(reducedMotion() ? 'answers' : 'lock');
  const [step, setStep] = useState(reducedMotion() ? PEOPLE.length : 0);
  const [joined, setJoined] = useState(false);
  const [burst, setBurst] = useState(0);
  // L'invitation reste 2,6 s sur l'écran verrouillé (ou jusqu'au toucher)
  useEffect(() => {
    if (phase !== 'lock') return;
    const id = setTimeout(() => setPhase('answers'), 2600);
    return () => clearTimeout(id);
  }, [phase]);
  // Les réponses arrivent une à une
  useEffect(() => {
    if (phase !== 'answers' || step >= PEOPLE.length) return;
    const id = setTimeout(() => setStep(s => s + 1), step === 0 ? 700 : 650);
    return () => clearTimeout(id);
  }, [phase, step]);
  // Sans toucher pendant 9 s, on rejoint quand même pour montrer la suite ; après « Je suis in », l'événement complet
  useEffect(() => {
    if (phase !== 'answers' || step < PEOPLE.length) return;
    if (joined) { const id = setTimeout(() => setPhase('event'), 1500); return () => clearTimeout(id); }
    if (reducedMotion()) return;
    const id = setTimeout(() => join(), 9000);
    return () => clearTimeout(id);
  }, [phase, step, joined]);
  const join = () => { if (joined) return; setJoined(true); setBurst(b => b + 1); };
  const reset = () => { setJoined(false); setStep(0); setPhase('lock'); };
  const shown = PEOPLE.slice(0, step);
  const ins = shown.filter(([, r]) => r === 'in').length + (joined ? 1 : 0);
  const waiting = phase === 'answers' && step >= PEOPLE.length && !joined;

  const card = (compact = false) => (
    <div className={`rounded-2xl bg-white shadow-md ${compact ? 'p-3' : 'p-4'}`}>
      <p className={`font-serif font-bold text-slate-900 ${compact ? 'text-lg' : 'text-xl'}`}>{t('landing.mock.title')}</p>
      <p className="mt-1 inline-block rounded-lg bg-orange-50 text-orange-700 text-xs font-bold px-2 py-1">{t('landing.mock.when')}</p>
      <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} />{t('landing.mock.where')}</p>
    </div>
  );

  return (
    <div className="relative mx-auto w-[300px]">
      <PhoneShell className="mx-auto shadow-orange-900/25">
        {phase === 'lock' && (
          <button onClick={() => setPhase('answers')} className="absolute inset-0 text-left bg-gradient-to-b from-[#1e1b4b] via-[#7c2d12] to-[#ea5a2b] pt-16 px-4 animate-[landingIn_.4s_ease-out]">
            <p className="text-center text-white/80 text-sm font-semibold">{t('landing.heroPhone.day')}</p>
            <p className="text-center text-white text-6xl font-light tracking-tight">18:42</p>
            <div className="mt-10 rounded-2xl bg-white/85 backdrop-blur p-3 shadow-lg animate-[landingIn_.5s_ease-out_both]" style={{ animationDelay: '500ms' }}>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span className="w-5 h-5 rounded-md bg-[#ea5a2b] text-white text-[9px] font-extrabold flex items-center justify-center">EV</span>
                <span className="font-semibold uppercase tracking-wide">EvLY</span><span className="ml-auto">{t('landing.heroPhone.now')}</span>
              </div>
              <p className="mt-1.5 text-sm text-slate-900"><b>{t('landing.heroPhone.notifTitle')}</b> {t('landing.heroPhone.notifText')}</p>
            </div>
            <p className="absolute bottom-8 inset-x-0 text-center text-xs font-semibold text-white/85 motion-safe:animate-pulse">👆 {t('landing.heroPhone.tapNotif')}</p>
          </button>
        )}
        {phase === 'answers' && (
          <div className="absolute inset-0 p-3 pt-8 space-y-2 animate-[landingIn_.4s_ease-out]">
            <div className="rounded-2xl bg-white shadow-md p-4">
              <p className="font-serif text-xl font-bold text-slate-900">{t('landing.mock.title')}</p>
              <p className="mt-1 inline-block rounded-lg bg-orange-50 text-orange-700 text-xs font-bold px-2 py-1">{t('landing.mock.when')}</p>
              <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} />{t('landing.mock.where')}</p>
              <div className="mt-3 grid grid-cols-3 gap-1.5 text-[11px] font-bold text-center">
                <button onClick={join} aria-pressed={joined}
                  className={`relative rounded-lg py-2 border-2 transition-all ${joined ? 'bg-emerald-600 border-emerald-600 text-white scale-105' : 'border-emerald-600 text-emerald-700 hover:bg-emerald-50'} ${waiting ? 'animate-[landingPulse_1.4s_ease-in-out_infinite]' : ''}`}>
                  {t('landing.mock.in')}
                </button>
                <span className="rounded-lg py-2 border-2 border-amber-400 text-amber-700">{t('landing.mock.maybe')}</span>
                <span className="rounded-lg py-2 border-2 border-slate-200 text-slate-500">{t('landing.mock.out')}</span>
              </div>
              <p className="mt-3 text-xs font-bold text-slate-600">{t('landing.mock.count', { n: ins })}</p>
            </div>
            {joined && (
              <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 ring-2 ring-emerald-400 px-3 py-2 animate-[landingIn_.35s_ease-out]">
                <Avatar name="★" tone="bg-emerald-600 text-white" />
                <span className="flex-1 text-sm font-bold text-emerald-800">{t('landing.fx.you')}</span>
                <span className="text-[11px] font-bold rounded-full px-2 py-0.5 bg-emerald-600 text-white">{t('landing.mock.in')}</span>
              </div>
            )}
            {shown.map(([name, r]) => (
              <div key={name} className="flex items-center gap-2.5 rounded-xl bg-white shadow-sm px-3 py-2 animate-[landingIn_.35s_ease-out]">
                <Avatar name={name} />
                <span className="flex-1 text-sm font-semibold text-slate-800">{name}</span>
                <span className={`text-[11px] font-bold rounded-full px-2 py-0.5 ${r === 'in' ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-700'}`}>
                  {r === 'in' ? t('landing.mock.in') : t('landing.mock.maybe')}
                </span>
              </div>
            ))}
          </div>
        )}
        {phase === 'event' && (
          <div className="absolute inset-0 p-3 pt-8 space-y-2 animate-[landingIn_.45s_ease-out]">
            {card()}
            <p className="flex items-center justify-between rounded-2xl bg-emerald-50 ring-1 ring-emerald-300 px-3 py-2 text-sm font-bold text-emerald-800">
              {t('landing.heroPhone.youIn')}<span className="text-xs font-semibold text-emerald-700">{t('landing.mock.count', { n: 5 })}</span>
            </p>
            {([
              [ShoppingBasket, t('landing.fx.bring1')],
              [Car, t('landing.fx.car')],
              [Receipt, t('landing.fx.expenses')],
            ] as const).map(([Icon, text], i) => (
              <p key={i} className="flex items-center gap-2 rounded-2xl bg-white shadow-sm p-3 text-sm text-slate-800 animate-[landingIn_.35s_ease-out_both]" style={{ animationDelay: `${200 + i * 180}ms` }}>
                <Icon size={16} className="text-indigo-600" />{text}
              </p>
            ))}
            <div className="rounded-2xl bg-white shadow-sm p-3 animate-[landingIn_.35s_ease-out_both]" style={{ animationDelay: '800ms' }}>
              <p className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wide"><MessageCircle size={13} />Chat</p>
              <div className="mt-2 flex items-start gap-2">
                <Avatar name="Julie" size="w-7 h-7 text-xs" />
                <p className="rounded-2xl rounded-tl-sm bg-slate-100 px-3 py-1.5 text-sm text-slate-800">{t('landing.heroPhone.chat')}</p>
              </div>
            </div>
          </div>
        )}
      </PhoneShell>
      <Confetti burst={burst} />
      <div className="mt-4 h-10 text-center">
        {waiting && <p className="inline-block rounded-full bg-slate-900 text-white text-sm font-bold px-4 py-2 shadow-lg animate-[landingIn_.4s_ease-out]">👆 {t('landing.fx.tapHint')}</p>}
        {(joined || phase === 'event') && (
          <p className="inline-flex items-center gap-3 sm:whitespace-nowrap rounded-full bg-emerald-600 text-white text-sm font-bold px-4 py-2 shadow-lg animate-[landingIn_.4s_ease-out]">
            {t('landing.fx.welcome')}
            <button onClick={reset} className="text-xs font-semibold underline underline-offset-2 text-emerald-100 hover:text-white">{t('landing.fx.again')}</button>
          </p>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ En bref
const BRIEF_GROUPS = [['l1', 'l2'], ['l3', 'l4'], ['l5'], ['copy']] as const;

/** « En bref » dessiné : les lignes arrivent une à une, la puce lue à gauche s'allume avec ses lignes dans le téléphone, puis
 *  « Copier le résumé » devient un message dans le groupe, avec le lien pour répondre sans compte. Toucher une puce l'affiche. */
export function BriefPhone({ active, onActive }: { active: number; onActive: (i: number) => void }) {
  const [ref, seen] = useInView<HTMLDivElement>('-20% 0px');
  const [lines, setLines] = useState(reducedMotion() ? 6 : 0);
  const [auto, setAuto] = useState(true);
  // Les lignes arrivent, puis la mise en avant passe d'une puce à l'autre toute seule (tant qu'on n'a pas touché une puce)
  useEffect(() => {
    if (!seen || lines >= 6) return;
    const id = setTimeout(() => setLines(n => n + 1), lines === 0 ? 300 : 260);
    return () => clearTimeout(id);
  }, [seen, lines]);
  useEffect(() => {
    if (!seen || lines < 6 || !auto || reducedMotion()) return;
    const id = setTimeout(() => onActive((active + 1) % BRIEF_GROUPS.length), active === 3 ? 4200 : 2400);
    return () => clearTimeout(id);
  }, [seen, lines, active, auto]);
  useEffect(() => { if (!seen) return; const stop = () => setAuto(false); window.addEventListener('evly-brief-pick', stop); return () => window.removeEventListener('evly-brief-pick', stop); }, [seen]);
  const order = ['l1', 'l2', 'l3', 'l4', 'l5', 'copy'];
  const on = (k: string) => (BRIEF_GROUPS[active] as readonly string[]).includes(k);
  const b = (k: string) => t(`landing.brief.${k}` as 'landing.brief.l1');
  const sent = active === 3;
  return (
    <div ref={ref} className="flex justify-center">
      <div className="h-[408px] sm:h-[486px] lg:h-[540px]">
        <PhoneShell className="origin-top scale-[0.76] sm:scale-90 lg:scale-100 shadow-orange-900/25" screen="bg-slate-200">
          {/* Fond : la carte de l'événement, assombrie sous la feuille */}
          <div className="absolute inset-0 p-3 pt-8 opacity-60">
            <div className="rounded-2xl bg-white p-4"><p className="font-serif text-lg font-bold text-slate-900">{b('title')}</p></div>
          </div>
          <div className="absolute inset-0 bg-slate-900/30" />
          {/* La feuille « En bref » */}
          <div className={`absolute inset-x-0 bottom-0 rounded-t-3xl bg-white px-4 pt-3 pb-5 shadow-2xl transition-transform duration-500 ${seen ? 'translate-y-0' : 'translate-y-full'}`}>
            <span className="block mx-auto w-10 h-1.5 rounded-full bg-slate-200" />
            <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-orange-600">{b('sheet')}</p>
            <p className="font-serif text-xl font-bold text-slate-900">{b('title')}</p>
            <div className="mt-3 space-y-1.5">
              {order.slice(0, 5).map((k, i) => (
                <p key={k} className={`rounded-xl px-3 py-1.5 text-[13px] transition-all duration-300 ${i < lines ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'} ${on(k) ? 'bg-orange-50 ring-2 ring-orange-400 text-slate-900 font-semibold' : 'bg-slate-50 text-slate-700'}`}>{b(k)}</p>
              ))}
              <p className={`mt-2 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all duration-300 ${lines >= 6 ? 'opacity-100' : 'opacity-0'} ${sent ? 'bg-emerald-600 text-white scale-[1.02]' : 'bg-indigo-600 text-white'}`}>
                <Copy size={15} />{sent ? b('copied') : b('copy')}
              </p>
            </div>
          </div>
          {/* Le résumé collé dans le groupe de discussion */}
          {sent && (
            <div className="absolute inset-x-3 top-9 z-10 rounded-2xl bg-[#e7f6e3] shadow-xl p-3 animate-[landingIn_.45s_ease-out_both]" style={{ animationDelay: '500ms' }}>
              <p className="text-[11px] font-bold text-emerald-700">{b('group')}</p>
              <p className="mt-1 whitespace-pre-line text-[13px] leading-snug text-slate-800">{b('msg')}</p>
              <p className="mt-1 text-[13px] font-semibold text-sky-700 underline">{b('link')}</p>
            </div>
          )}
        </PhoneShell>
      </div>
    </div>
  );
}

export const pickBrief = () => window.dispatchEvent(new Event('evly-brief-pick'));
