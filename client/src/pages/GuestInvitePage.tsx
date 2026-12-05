import { useState, useEffect } from 'react';
import { PartyReveal } from '../components/plans/PartyStepper';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { CalendarDays, ArrowRight, Loader2, MapPin, Users, Check, HelpCircle, X, MessageSquare, Car, Image, Bell } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { LogoIcon } from '../components/ui/Logo';
import { TermsModal } from '../components/ui/TermsModal';
import { savePendingInvite, clearPendingInvite } from '../lib/pendingInvite';
import { getLightToken, setLightToken, clearLightToken } from '../lib/lightGuest';
import { intlLocale, t } from '../i18n';
import { RichText } from '../lib/richText';
import { Trans } from 'react-i18next';
import { LanguagePicker } from '../components/ui/LanguagePicker';

type Rsvp = 'in' | 'maybe' | 'out';

// Personne connectée : aperçu court, puis « Rejoindre ce Plan » (/api/plans/guest-invite)
interface InvitePreview {
  planId: string;
  title: string;
  eventDate: string | null;
  creatorPseudo: string;
  alreadyMember: boolean;
  full: boolean;
}

// Personne sans compte : aperçu complet et réponse en un clic (/api/invite, serveur lib/lightGuest.ts)
interface PublicPreview {
  planId: string;
  title: string;
  description: string | null;
  eventDate: string | null;
  endDate: string;
  location: string | null;
  creatorName: string;
  /** null : liste des participants réservée (Mode annonce) */
  counts: { in: number; maybe: number } | null;
  places?: { taken: number; max: number } | null;
  /** Accompagnants permis par réponse (0 = la question « Vous serez combien ? » n'est pas posée) */
  companionsMax?: number;
  full: boolean;
  /** Père Noël secret : seuls les comptes entrent dans le tirage */
  santa?: boolean;
  me: { firstName: string | null; rsvp: Rsvp; partySize?: number } | null;
  participants?: { name: string; rsvp: Rsvp; isMe: boolean; partySize?: number }[];
}

const RSVP_OPTIONS: { value: Rsvp; label: string; icon: typeof Check; active: string; idle: string }[] = [
  { value: 'in', label: t('auth.guest.rsvpIn'), icon: Check, active: 'bg-emerald-500 border-emerald-500 text-white', idle: 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10' },
  { value: 'maybe', label: t('auth.guest.rsvpMaybe'), icon: HelpCircle, active: 'bg-amber-500 border-amber-500 text-white', idle: 'border-amber-500/40 text-amber-300 hover:bg-amber-500/10' },
  { value: 'out', label: t('auth.guest.rsvpOut'), icon: X, active: 'bg-slate-500 border-slate-500 text-white', idle: 'border-slate-600 text-slate-300 hover:bg-slate-700/40' },
];

const CONFIRMATION: Record<Rsvp, string> = {
  in: t('auth.guest.confirmIn'),
  maybe: t('auth.guest.confirmMaybe'),
  out: t('auth.guest.confirmOut'),
};

function formatDate(iso: string | null) {
  return iso
    ? new Intl.DateTimeFormat(intlLocale(), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
    : null;
}

export function GuestInvitePage() {
  const [params] = useSearchParams();
  const { user, loading } = useAuth();
  const token = params.get('token') ?? '';
  // Ouverte depuis « Voir l’événement » de Découvrir : ce n’est pas une invitation personnelle
  const fromDiscover = params.get('from') === 'discover';

  if (loading) return null;
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 flex items-center justify-center p-4 relative">
      <div className="absolute top-3 right-3 text-slate-300" style={{ marginTop: 'var(--sa-top, 0px)' }}>
        <LanguagePicker compact loggedIn={!!user} />
      </div>
      <div className="w-full max-w-md py-6">
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <LogoIcon size={64} />
          </div>
          <h1 className="text-2xl font-black text-white">{fromDiscover ? t('auth.guest.eventTitle') : t('auth.guest.invited')}</h1>
        </div>
        {user ? <MemberInvite token={token} fromDiscover={fromDiscover} /> : <AnonymousInvite token={token} fromDiscover={fromDiscover} />}
      </div>
    </div>
  );
}

// ─── Sans compte ──────────────────────────────────────────────────────────────

function AnonymousInvite({ token, fromDiscover }: { token: string; fromDiscover: boolean }) {
  const navigate = useNavigate();
  const [preview, setPreview] = useState<PublicPreview | null>(null);
  const [error, setError] = useState('');
  const [firstName, setFirstName] = useState('');
  const [sending, setSending] = useState<Rsvp | null>(null);
  const [showTerms, setShowTerms] = useState(false);
  const [justAnswered, setJustAnswered] = useState(false);
  // Nombre de personnes qui viennent, la personne comprise (accompagnants)
  const [partySize, setPartySize] = useState(1);
  const [partyBusy, setPartyBusy] = useState(false);

  const lightHeaders = () => {
    const lt = getLightToken();
    return lt ? { Authorization: `Bearer ${lt}` } : {};
  };

  useEffect(() => {
    if (!token) { setError(t('auth.guest.incomplete')); return; }
    api.get(`/invite/${token}`, { headers: lightHeaders() })
      .then(res => setPreview(res.data))
      .catch(err => setError(err.response?.data?.error || t('auth.guest.invalid')));
  }, [token]);

  async function answer(rsvp: Rsvp) {
    if (!preview || sending) return;
    setSending(rsvp);
    setError('');
    try {
      const { data } = await api.post(`/invite/${token}/respond`, { rsvp, firstName, ...(!preview.me && rsvp !== 'out' && (preview.companionsMax ?? 0) > 0 ? { partySize } : {}) }, { headers: lightHeaders() });
      setLightToken(data.lightToken);
      setPreview(data);
      setJustAnswered(true);
    } catch (err: any) {
      setError(err.response?.data?.error || t('common.retryError'));
    } finally {
      setSending(null);
    }
  }

  // Changer le nombre de personnes après avoir répondu
  async function changeParty(n: number) {
    if (!preview?.me) return;
    setPartyBusy(true);
    setError('');
    try {
      const { data } = await api.post(`/invite/${token}/respond`, { rsvp: preview.me.rsvp, partySize: n }, { headers: lightHeaders() });
      setPreview(data);
    } catch (err: any) {
      setError(err.response?.data?.error || t('common.retryError'));
    } finally {
      setPartyBusy(false);
    }
  }

  async function removeAnswer() {
    if (!confirm(t('auth.guest.removeConfirm'))) return;
    try {
      const { data } = await api.delete(`/invite/${token}/respond`, { headers: lightHeaders() });
      if (data.accountDeleted) clearLightToken();
      const res = await api.get(`/invite/${token}`, { headers: lightHeaders() });
      setPreview(res.data);
      setJustAnswered(false);
    } catch (err: any) {
      setError(err.response?.data?.error || t('common.error'));
    }
  }

  // Inscription / connexion : on revient ici ensuite, et les réponses passent sur le compte
  function goAuth(register: boolean) {
    savePendingInvite(token);
    const q = new URLSearchParams({ redirect: `/invitation?token=${token}${fromDiscover ? '&from=discover' : ''}` });
    if (register) {
      q.set('mode', 'inscription');
      const name = preview?.me?.firstName ?? firstName;
      if (name) q.set('prenom', name);
    }
    navigate(`/auth?${q.toString()}`);
  }

  if (!preview) {
    return (
      <Card>
        {error
          ? <ErrorBox text={error} />
          : <div className="flex justify-center py-6"><Loader2 size={20} className="animate-spin text-slate-400" /></div>}
        {error && <Link to="/auth" className="block text-center text-sm text-slate-400 hover:text-slate-200">{t('auth.guest.goToEvly')}</Link>}
      </Card>
    );
  }

  const me = preview.me;
  return (
    <div className="space-y-4">
      <Card>
        <PlanSummary preview={preview} />
        {fromDiscover && <p className="text-xs text-slate-400 leading-relaxed">{t('auth.guest.eventText')}</p>}

        {preview.santa && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-400/30 p-3 space-y-2.5">
            <p className="text-sm text-rose-100 leading-relaxed">🎅 {t('noel.inviteNote')}</p>
            <button onClick={() => goAuth(true)}
              className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-colors text-sm">
              {t('noel.inviteCta')} <ArrowRight size={16} />
            </button>
            <button onClick={() => goAuth(false)} className="w-full text-xs text-rose-100/80 underline hover:text-white">{t('noel.login')}</button>
          </div>
        )}

        {me ? (
          <>
            {justAnswered && (
              <p className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
                {CONFIRMATION[me.rsvp]}
              </p>
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                {me.firstName ? t('auth.guest.yourAnswerName', { name: me.firstName }) : t('auth.guest.yourAnswer')}
              </p>
              <RsvpButtons value={me.rsvp} sending={sending} onChoose={answer} disabledIn={preview.full && me.rsvp === 'out'} />
            </div>
            {(preview.companionsMax ?? 0) > 0 && me.rsvp !== 'out' && (
              <PartyReveal dark value={Math.max(1, me.partySize ?? 1)} max={(preview.companionsMax ?? 0) + 1} busy={partyBusy} onChange={changeParty} />
            )}
            {preview.participants && preview.participants.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">{t('auth.guest.whoComes')}</p>
                <ul className="flex flex-wrap gap-1.5">
                  {preview.participants.map((p, i) => (
                    <li key={i} className={`text-xs px-2.5 py-1 rounded-full border ${p.rsvp === 'in' ? 'border-emerald-500/30 text-emerald-200 bg-emerald-500/10' : 'border-amber-500/30 text-amber-200 bg-amber-500/10'}`}>
                      {p.name}{p.isMe ? t('auth.guest.you') : ''}{(p.partySize ?? 1) > 1 ? ` (${p.partySize})` : ''}{p.rsvp === 'maybe' ? t('auth.guest.maybeTag') : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : preview.full ? (
          <p className="text-sm text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">{t('auth.guest.full')}</p>
        ) : (
          <div className="space-y-3">
            <div>
              <label htmlFor="invite-firstname" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">{t('auth.guest.yourFirstName')}</label>
              <input
                id="invite-firstname"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                maxLength={30}
                autoComplete="given-name"
                placeholder={t('auth.guest.firstNamePlaceholder')}
                className="w-full px-4 py-3 bg-slate-900/60 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
              />
            </div>
            {(preview.companionsMax ?? 0) > 0 && (
              <PartyReveal dark value={partySize} max={(preview.companionsMax ?? 0) + 1} onChange={setPartySize} />
            )}
            <RsvpButtons value={null} sending={sending} onChoose={answer} disabled={!firstName.trim()} />
            <p className="text-[11px] text-slate-500 leading-relaxed">
              <Trans i18nKey="auth.guest.noAccount" components={{
                terms: <button type="button" onClick={() => setShowTerms(true)} className="underline hover:text-slate-300" />,
                privacy: <Link to="/confidentialite" className="underline hover:text-slate-300" />,
              }} />
            </p>
          </div>
        )}

        {error && <ErrorBox text={error} />}
      </Card>

      {me ? (
        <Card>
          <p className="text-white font-semibold text-sm">{t('auth.guest.enjoyFully')}</p>
          <ul className="grid grid-cols-2 gap-2 text-xs text-slate-300">
            <li className="flex items-center gap-2"><MessageSquare size={14} className="text-indigo-400" /> {t('auth.guest.chat')}</li>
            <li className="flex items-center gap-2"><Car size={14} className="text-indigo-400" /> {t('auth.guest.rides')}</li>
            <li className="flex items-center gap-2"><Image size={14} className="text-indigo-400" /> {t('auth.guest.photos')}</li>
            <li className="flex items-center gap-2"><Bell size={14} className="text-indigo-400" /> {t('auth.guest.reminders')}</li>
          </ul>
          <button
            onClick={() => goAuth(true)}
            className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-colors text-sm"
          >
            {t('auth.guest.createAccount')} <ArrowRight size={16} />
          </button>
          <p className="text-center text-xs text-slate-500">
            {t('auth.guest.answerKept')}{' '}
            <button onClick={() => goAuth(false)} className="text-slate-300 hover:text-white underline">{t('auth.guest.haveAccount')}</button>
          </p>
          <button onClick={removeAnswer} className="w-full text-[11px] text-slate-500 hover:text-slate-300">
            {t('auth.guest.removeAnswer')}
          </button>
        </Card>
      ) : (
        <p className="text-center text-sm text-slate-400">
          {t('auth.guest.alreadyAccount')}{' '}
          <button onClick={() => goAuth(false)} className="text-indigo-300 hover:text-indigo-200 font-medium">{t('auth.guest.login')}</button>
        </p>
      )}

      {showTerms && <TermsModal readOnly onClose={() => setShowTerms(false)} />}
    </div>
  );
}

function RsvpButtons({ value, sending, onChoose, disabled, disabledIn }: {
  value: Rsvp | null; sending: Rsvp | null; onChoose: (r: Rsvp) => void; disabled?: boolean; disabledIn?: boolean;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {RSVP_OPTIONS.map(({ value: v, label, icon: Icon, active, idle }) => (
        <button
          key={v}
          onClick={() => v !== value && onChoose(v)}
          disabled={disabled || !!sending || (disabledIn && v !== 'out')}
          aria-pressed={value === v}
          className={`flex flex-col items-center gap-1 py-3 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-40 ${value === v ? active : idle}`}
        >
          {sending === v ? <Loader2 size={18} className="animate-spin" /> : <Icon size={18} />}
          {label}
        </button>
      ))}
    </div>
  );
}

function PlanSummary({ preview }: { preview: PublicPreview }) {
  const date = formatDate(preview.eventDate);
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0">
          <CalendarDays size={18} className="text-white" />
        </div>
        <div className="min-w-0">
          <p className="text-white font-bold">{preview.title}</p>
          <p className="text-slate-400 text-xs mt-0.5">{t('auth.guest.proposedBy', { name: preview.creatorName })}</p>
        </div>
      </div>
      <div className="space-y-1.5 text-sm">
        {date && <p className="flex items-center gap-2 text-indigo-200 first-letter:uppercase"><CalendarDays size={14} className="text-indigo-400 flex-shrink-0" /><span className="first-letter:uppercase">{date}</span></p>}
        {preview.location && <p className="flex items-center gap-2 text-slate-300"><MapPin size={14} className="text-indigo-400 flex-shrink-0" />{preview.location}</p>}
        {(preview.counts || preview.places) && (
          <p className="flex items-center gap-2 text-slate-300">
            <Users size={14} className="text-indigo-400 flex-shrink-0" />
            {preview.counts
              ? <>{t('auth.guest.participants', { count: preview.counts.in })}{preview.counts.maybe > 0 ? t('auth.guest.maybeCount', { count: preview.counts.maybe }) : ''}</>
              : t('plan.summary.places', { taken: preview.places!.taken, max: preview.places!.max })}
          </p>
        )}
      </div>
      {preview.description && (
        <RichText text={preview.description} className="text-sm text-slate-300 bg-slate-900/50 rounded-xl p-3 border border-slate-700/40" />
      )}
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="bg-slate-800/60 backdrop-blur-md rounded-2xl p-6 shadow-2xl border border-slate-700/50 space-y-4">{children}</div>;
}

function ErrorBox({ text }: { text: string }) {
  return <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{text}</p>;
}

// ─── Personne connectée (inchangé) ────────────────────────────────────────────

function MemberInvite({ token, fromDiscover }: { token: string; fromDiscover: boolean }) {
  const navigate = useNavigate();
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  // Depuis Découvrir : la fiche complète (description, lieu, places), lue par l’aperçu public
  const [details, setDetails] = useState<PublicPreview | null>(null);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!token) { setError(t('auth.guest.incomplete')); return; }
    api.get(`/plans/guest-invite/${token}`)
      .then(res => setPreview(res.data))
      .catch(err => {
        clearPendingInvite();
        setError(err.response?.data?.error || t('auth.guest.invalid'));
      });
    if (fromDiscover) api.get(`/invite/${token}`).then(res => setDetails(res.data)).catch(() => {});
  }, [token, fromDiscover]);

  async function handleJoin() {
    if (!preview) return;
    if (preview.alreadyMember) {
      clearPendingInvite();
      navigate(`/dashboard?planId=${preview.planId}`);
      return;
    }
    setJoining(true);
    setError('');
    try {
      const { data } = await api.post(`/plans/guest-invite/${token}/accept`);
      clearPendingInvite();
      navigate(`/dashboard?planId=${data.planId}`);
    } catch (err: any) {
      setError(err.response?.data?.error || t('common.error'));
    } finally {
      setJoining(false);
    }
  }

  function handleIgnore() {
    clearPendingInvite();
    navigate('/dashboard');
  }

  const dateFmt = formatDate(preview?.eventDate ?? null);

  return (
    <Card>
      {!preview && !error && (
        <div className="flex justify-center py-6">
          <Loader2 size={20} className="animate-spin text-slate-400" />
        </div>
      )}

      {preview && details && <PlanSummary preview={details} />}

      {preview && !details && (
        <div className="flex items-start gap-3 p-4 bg-slate-900/60 rounded-xl border border-slate-700/40">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <CalendarDays size={18} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-white font-bold text-sm">{preview.title}</p>
            <p className="text-slate-400 text-xs mt-0.5">{t('auth.guest.proposedBy', { name: `@${preview.creatorPseudo}` })}</p>
            {dateFmt && <p className="text-indigo-300 text-xs mt-1 first-letter:uppercase">{dateFmt}</p>}
          </div>
        </div>
      )}

      {preview && !preview.alreadyMember && fromDiscover && (
        <p className="text-xs text-slate-400 leading-relaxed">{t('auth.guest.eventText')}</p>
      )}

      {preview && !preview.alreadyMember && !fromDiscover && (
        <p className="text-xs text-slate-400 leading-relaxed">
          <Trans i18nKey="auth.guest.onlyThisPlan" components={{ b: <strong className="text-slate-300" /> }} />
        </p>
      )}

      {error && <ErrorBox text={error} />}

      {preview && (preview.full && !preview.alreadyMember ? (
        <p className="text-sm text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
          {t('auth.guest.full')}
        </p>
      ) : (
        <button
          onClick={handleJoin}
          disabled={joining}
          className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold rounded-xl transition-colors text-sm"
        >
          {joining ? t('common.wait') : (
            <>
              {preview.alreadyMember ? t('auth.guest.openPlan') : fromDiscover ? t('auth.guest.rsvpIn') : t('auth.guest.joinPlan')}
              <ArrowRight size={16} />
            </>
          )}
        </button>
      ))}

      <button
        onClick={handleIgnore}
        className="w-full py-2 text-slate-500 hover:text-slate-300 text-sm transition-colors"
      >
        {error ? t('auth.guest.goToEvly') : t('auth.guest.ignore')}
      </button>
    </Card>
  );
}
