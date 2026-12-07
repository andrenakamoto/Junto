import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trans } from 'react-i18next';
import { ArrowRight, Camera, Images, Loader2, QrCode } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { LogoFull } from '../components/ui/Logo';
import { LanguagePicker } from '../components/ui/LanguagePicker';
import { TermsModal } from '../components/ui/TermsModal';
import { DateTimeField } from '../components/ui/DateTimeField';
import { getLightToken, setLightToken } from '../lib/lightGuest';
import { t } from '../i18n';

// Album photo sans événement (page publique /nouvel-album, serveur : POST /api/albums/new, 2026-12-07, demande de l'utilisateur) :
// un nom, une date, et l'album est prêt (lien, QR code, affiche). Sans compte : l'organisateur est un invité léger (même jeton
// qu'« Organiser une sortie »), 100 photos et 3 jours ; un compte gratuit le fait passer à 600 photos et 7 jours, avec le même lien.

const inputClass = 'w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500';

export function NewAlbumPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [existing, setExisting] = useState<string | null>(null);
  const [needAccount, setNeedAccount] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  useEffect(() => { document.title = `${t('album.create.title')} · EvLY`; }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setExisting(null); setNeedAccount(false);
    if (!title.trim()) { setError(t('album.create.needName')); return; }
    if (!date) { setError(t('album.create.needDate')); return; }
    if (!user && !firstName.trim()) { setError(t('album.create.needFirstName')); return; }
    setBusy(true);
    try {
      const light = getLightToken();
      const { data } = await api.post<{ token: string; lightToken?: string }>('/albums/new',
        { title: title.trim(), date: date.slice(0, 10), ...(user ? {} : { firstName: firstName.trim(), email: email.trim() }) },
        { headers: !user && light ? { 'x-album-owner': light } : {} });
      if (data.lightToken) setLightToken(data.lightToken);
      navigate(`/album?t=${encodeURIComponent(data.token)}&nouveau=1`);
    } catch (err: any) {
      const d = err?.response?.data;
      setError(d?.error || t('common.error'));
      if (d?.token) setExisting(d.token);
      if (d?.needAccount) setNeedAccount(true);
      setBusy(false);
    }
  }

  if (loading) return null;
  const signupTo = `/auth?mode=inscription&redirect=${encodeURIComponent('/nouvel-album')}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-gradient-to-br from-indigo-600 via-indigo-500 to-rose-500 text-white px-5 pb-16" style={{ paddingTop: 'calc(1.25rem + var(--sa-top, 0px))' }}>
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between">
            <Link to="/" className="inline-flex items-center rounded-full bg-white px-3.5 py-1 shadow-sm"><LogoFull light iconSize={24} /></Link>
            <div className="text-white"><LanguagePicker compact loggedIn={!!user} /></div>
          </div>
          <p className="mt-7 text-sm font-semibold uppercase tracking-wider text-white/80">📸 {t('album.page.title')}</p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold leading-tight" style={{ fontFamily: 'Fraunces, serif' }}>{t('album.create.title')}</h1>
          <p className="mt-2 text-white/90">{t('album.create.subtitle')}</p>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 -mt-10 pb-16 space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {([{ icon: Camera, k: 'step1' }, { icon: QrCode, k: 'step2' }, { icon: Images, k: 'step3' }] as const).map(({ icon: Icon, k }, i) => (
            <div key={k} className="bg-white rounded-2xl shadow-md border border-slate-200 p-3 text-center">
              <div className="mx-auto w-9 h-9 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center"><Icon size={18} /></div>
              <p className="mt-2 text-[12px] leading-snug font-semibold text-slate-700"><span className="text-indigo-600">{i + 1}.</span> {t(`album.create.${k}`)}</p>
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="bg-white rounded-2xl shadow-md border border-slate-200 p-5 space-y-4">
          <label className="block">
            <span className="block text-sm font-semibold text-slate-700 mb-1.5">{t('album.create.name')}</span>
            <input value={title} onChange={e => setTitle(e.target.value)} maxLength={100} autoFocus placeholder={t('album.create.namePlaceholder')} className={inputClass} />
          </label>
          <div>
            <span className="block text-sm font-semibold text-slate-700 mb-1.5">{t('album.create.date')}</span>
            <DateTimeField mode="date" value={date} onChange={setDate} required />
          </div>
          {!user && (
            <>
              <label className="block">
                <span className="block text-sm font-semibold text-slate-700 mb-1.5">{t('album.create.firstName')}</span>
                <input value={firstName} onChange={e => setFirstName(e.target.value)} maxLength={30} autoComplete="given-name" placeholder={t('album.create.firstNamePlaceholder')} className={inputClass} />
              </label>
              <label className="block">
                <span className="block text-sm font-semibold text-slate-700 mb-1.5">{t('album.create.email')}</span>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={200} autoComplete="email" inputMode="email" className={inputClass} />
                <span className="block text-xs text-slate-500 mt-1">{t('album.create.emailHint')}</span>
              </label>
            </>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2.5 space-y-2">
              <p className="text-sm text-red-700">{error}</p>
              {(existing || needAccount) && (
                <div className="flex flex-wrap gap-2">
                  {existing && <Link to={`/album?t=${encodeURIComponent(existing)}`} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-700">{t('album.create.openExisting')}</Link>}
                  {needAccount && <Link to={signupTo} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold">{t('album.create.signup')}</Link>}
                </div>
              )}
            </div>
          )}

          <button type="submit" disabled={busy} className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-indigo-600 text-white text-lg font-bold shadow hover:bg-indigo-700 disabled:opacity-60">
            {busy ? <Loader2 size={20} className="animate-spin" /> : <ArrowRight size={20} />}{t('album.create.submit')}
          </button>
          <p className="text-xs text-slate-500 text-center">{t(user ? 'album.create.accountNote' : 'album.create.freeNote')}</p>
          {!user && (
            <p className="text-[11px] text-slate-400 leading-relaxed">
              <Trans i18nKey="album.create.legal" components={{
                terms: <button type="button" onClick={() => setShowTerms(true)} className="underline hover:text-slate-600" />,
                privacy: <Link to="/confidentialite" className="underline hover:text-slate-600" />,
              }} />
            </p>
          )}
        </form>
      </main>
      {showTerms && <TermsModal readOnly onClose={() => setShowTerms(false)} />}
    </div>
  );
}
