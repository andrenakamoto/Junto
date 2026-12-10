import { savePhotosMode } from '../lib/savePhotos';
import { SavePhotosModal } from '../components/ui/SavePhotosModal';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowDownUp, ArrowLeft, ArrowRight, Camera, Check, CheckCircle2, Circle, Copy, Download, EyeOff, Eye, Heart, Loader2, Images, ListChecks, MessageCircle, QrCode, Sparkles, Trash2 } from 'lucide-react';
import { getLightToken } from '../lib/lightGuest';
import { AlbumPosterModal } from '../components/plans/AlbumPosterModal';
import { AlbumFilmModal } from '../components/plans/AlbumFilmModal';
import { pickFilmPhotos } from '../lib/albumFilm';
import api from '../services/api';
import { LogoFull } from '../components/ui/Logo';
import { Modal } from '../components/ui/Modal';
import { PhotoViewer, type ViewerPhoto } from '../components/chat/PhotoViewer';
import { albumDevice, albumLink, albumName, albumPhotoName, albumPhotoUrl, albumSavedIds, albumZipPickUrl, markAlbumSaved, saveAlbumName, shrinkPhoto, type AlbumView } from '../lib/album';
import { intlLocale, t } from '../i18n';
import { photoExifDate } from '../lib/exifDate';

// Tri des photos : dernières ajoutées (ordre du serveur), prise de vue (ordre de la soirée), par personne, par cœurs
const ALBUM_SORTS = ['added', 'taken', 'person', 'likes'] as const;
type AlbumSort = typeof ALBUM_SORTS[number];
// Heure de prise de vue, sinon heure d'ajout (photo sans métadonnées, ou envoyée avant le 10.12.2026)
const takenTime = (p: { takenAt?: string | null; createdAt: string }) => new Date(p.takenAt ?? p.createdAt).getTime();
function sortPhotos<P extends { author: string; takenAt?: string | null; createdAt: string; likes: number }>(list: P[], sort: AlbumSort): P[] {
  if (sort === 'added') return list;
  const out = [...list];
  if (sort === 'taken') out.sort((a, b) => takenTime(a) - takenTime(b));
  else if (sort === 'likes') out.sort((a, b) => b.likes - a.likes || takenTime(a) - takenTime(b));
  else out.sort((a, b) => a.author.localeCompare(b.author, undefined, { sensitivity: 'base' }) || takenTime(a) - takenTime(b));
  return out;
}

// Album souvenir d'une soirée (serveur : routes/albums.ts), page publique /album?t=<lien> : sans compte ni app, on y ajoute ses
// photos (réduites dans le téléphone avant l'envoi), on les voit toutes, on met des cœurs et on télécharge tout en ZIP.
// L'organisation (créateur du Plan, organisateurs du Cercle, connectés) masque ou retire n'importe quelle photo.

// Photo reconnue par son type, ou par son extension quand le téléphone n'en donne pas (fichiers du dossier Téléchargements sur Android)
const PHOTO_EXT = /\.(jpe?g|png|heic|heif|webp|gif|avif|bmp|tiff?)$/i;
const isPhotoFile = (f: File) => f.type.startsWith('image/') || (!f.type || f.type === 'application/octet-stream') && PHOTO_EXT.test(f.name);
const isHeic = (f: File) => /heic|heif/i.test(f.type) || /\.(heic|heif)$/i.test(f.name);
// Navigateur intégré d'une app (Instagram, Facebook, Messenger, Snapchat, TikTok, LinkedIn) : le choix de plusieurs photos y échoue souvent
const IN_APP = typeof navigator !== 'undefined' && /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|Snapchat|musical_ly|BytedanceWebview|LinkedInApp|Line\//i.test(navigator.userAgent);
const ANDROID = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

const dayFmt = () => new Intl.DateTimeFormat(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric' });

export default function AlbumPage() {
  const [params] = useSearchParams();
  const token = params.get('t') ?? '';
  const device = useMemo(() => albumDevice(), []);
  // Organisateur sans compte d'un album sans événement (2026-12-07) : reconnu par son jeton d'invité léger
  const headers = useMemo(() => { const l = getLightToken(); return { 'x-album-device': device, ...(l ? { 'x-album-owner': l } : {}) }; }, [device]);
  const isNew = params.get('nouveau') === '1';
  const [showPoster, setShowPoster] = useState(false);
  const [showFilm, setShowFilm] = useState(false);
  const [album, setAlbum] = useState<AlbumView | null>(null);
  const [missing, setMissing] = useState(false);
  const [askName, setAskName] = useState(false);
  const [name, setName] = useState(albumName());
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [failed, setFailed] = useState(0);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const navigate = useNavigate();
  const [manageBusy, setManageBusy] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  // Enregistrer toutes les photos sur téléphone (2026-12-01) ; avant tout return anticipé
  const saveMode = savePhotosMode();
  // Photos à enregistrer (ids) ; mémoire des photos déjà enregistrées sur l'appareil, filtre par personne, sélection (2026-12-07)
  const [saving, setSaving] = useState<string[] | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  // Personnes choisies (plusieurs à la fois, 2026-12-07) : 'me' ou prénoms ; vide = tout le monde
  const [who, setWho] = useState<Set<string>>(() => new Set());
  // Tri des photos (2026-12-10, demande de l'utilisateur), mémorisé sur l'appareil
  const [sort, setSortState] = useState<AlbumSort>(() => {
    try { const s = localStorage.getItem('evly_album_sort'); return (ALBUM_SORTS as readonly string[]).includes(s ?? '') ? s as AlbumSort : 'added'; } catch { return 'added'; }
  });
  const setSort = (s: AlbumSort) => { setSortState(s); try { localStorage.setItem('evly_album_sort', s); } catch { /* sans mémoire */ } };
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // Suppression de plusieurs photos (2026-12-10) : confirmation puis envoi
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // Sans filtre de type : sur Android, ouvre le gestionnaire de fichiers (Téléchargements…) au lieu de la seule galerie (2026-12-10)
  const filesInput = useRef<HTMLInputElement>(null);
  const pickFiles = useRef(false); // le prénom demandé, ouvrir ensuite le sélecteur choisi
  const loggedIn = (() => { try { return !!localStorage.getItem('estelle_token'); } catch { return false; } })();

  const load = useCallback(async () => {
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) { setMissing(true); return; }
    try {
      const { data } = await api.get<AlbumView>(`/albums/public/${token}`, { headers });
      setAlbum(data); setMissing(false);
      document.title = `${data.title} · ${t('album.page.title')} · EvLY`;
    } catch (e: any) {
      if (e?.response?.status === 404) setMissing(true);
    }
  }, [token, headers]);

  useEffect(() => { if (album?.id) setSaved(albumSavedIds(album.id)); }, [album?.id]);

  // Chargé à l'ouverture, puis toutes les 30 s tant que la page est affichée (les photos des autres arrivent pendant la soirée)
  useEffect(() => {
    load();
    const id = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 30_000);
    return () => clearInterval(id);
  }, [load]);

  function pick() {
    setError('');
    pickFiles.current = false;
    if (!album?.me && !albumName()) { setAskName(true); return; }
    input.current?.click();
  }

  async function upload(el: HTMLInputElement) {
    const files = el.files;
    if (!files?.length || !album) return;
    const list = Array.from(files).filter(isPhotoFile);
    const room = Math.max(0, album.maxPerDevice - album.myCount);
    const todo = list.slice(0, room);
    setFailed(0); setError('');
    // Avant, une sélection sans photo reconnue affichait « L'album est plein » (faux) : message juste selon le cas
    if (!todo.length) { setError(t(list.length ? 'album.page.full' : 'album.page.noPhoto')); el.value = ''; return; }
    let done = 0, bad = 0;
    setProgress({ done, total: todo.length });
    // Deux envois à la fois : rapide sans saturer le réseau de la salle
    const queue = [...todo];
    const worker = async () => {
      for (let f = queue.shift(); f; f = queue.shift()) {
        try {
          const taken = await photoExifDate(f); // avant la réduction, qui efface les métadonnées
          const blob = await shrinkPhoto(f);
          const form = new FormData();
          form.append('name', album?.me?.name ?? albumName());
          if (taken) { form.append('takenAt', taken.date); if (taken.offset) form.append('takenOffset', taken.offset); }
          // Type forcé : un fichier sans type (dossier Téléchargements) serait refusé par le serveur. Un HEIC que ce navigateur ne
          // sait pas réduire (Chrome sur Android) part tel quel : le serveur le convertit (2026-12-10)
          const typed = blob.type.startsWith('image/') ? blob : new Blob([blob], { type: isHeic(f) ? 'image/heic' : 'image/jpeg' });
          form.append('photo', typed, f.name.replace(/\.(heic|heif|png|webp)$/i, '.jpg') || 'photo.jpg');
          // Réseau d'une salle pleine : un second essai si la requête n'a reçu aucune réponse
          try { await api.post(`/albums/public/${token}/photos`, form, { headers }); }
          catch (e: any) { if (e?.response) throw e; await sleep(1500); await api.post(`/albums/public/${token}/photos`, form, { headers }); }
        } catch (e: any) {
          bad++;
          const msg = e?.response?.data?.error;
          if (msg) setError(msg);
        }
        done++; setProgress({ done, total: todo.length });
      }
    };
    await Promise.all([worker(), worker()]);
    setProgress(null); setFailed(bad);
    el.value = '';
    await load();
  }

  async function like(id: string) {
    if (!album) return;
    setAlbum({ ...album, photos: album.photos.map(p => p.id === id ? { ...p, liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) } : p) });
    try { await api.post(`/albums/public/${token}/photos/${id}/like`, {}, { headers }); } catch { load(); }
  }
  async function remove(id: string) {
    await api.delete(`/albums/public/${token}/photos/${id}`, { headers });
    await load();
  }
  // Supprimer la sélection : seulement ses photos (ou toutes pour l'organisation), 4 à la fois ; le serveur revérifie chaque photo
  async function removeMany(ids: string[]) {
    setDeleting(true); setError('');
    let failed = 0;
    const queue = [...ids];
    await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        try { await api.delete(`/albums/public/${token}/photos/${id}`, { headers }); } catch { failed++; }
      }
    }));
    if (failed) setError(t('album.dl.selDeleteFailed'));
    setConfirmDelete(false); setDeleting(false); setSelecting(false); setSelected(new Set());
    await load();
  }
  async function setHidden(id: string, hidden: boolean) {
    try { await api.put(`/albums/public/${token}/photos/${id}/hidden`, { hidden }, { headers }); } catch { /* rechargé ci-dessous */ }
    await load();
  }

  if (missing) return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center gap-6">
      <LogoFull light iconSize={44} />
      <p className="text-slate-600 max-w-sm">{t('album.page.notFound')}</p>
      <Link to="/" className="text-indigo-600 font-semibold">www.evly.ch</Link>
    </div>
  );
  if (!album) return <div className="min-h-screen bg-slate-50 flex items-center justify-center"><Loader2 className="animate-spin text-slate-400" /></div>;

  const visible = album.photos.filter(p => !p.hidden);
  // Téléchargement coupé par l'organisation (2026-12-01) : les autres regardent seulement ; l'organisation garde le téléchargement
  const canDownload = album.canDownload ?? true;
  const blocked = album.allowDownload === false;
  // Numéro donné par le serveur (ordre d'arrivée) ; ancien serveur : ordre d'arrivée parmi les photos reçues
  const photoName = (p: AlbumView['photos'][number]) => albumPhotoName(album.title, p.author, p.n ?? album.photos.length - album.photos.indexOf(p));
  const ordered = sortPhotos(album.photos, sort);
  const viewerPhotos: ViewerPhoto[] = ordered.map(p => ({
    id: p.id, src: albumPhotoUrl(token, p.key), download: blocked ? albumPhotoUrl(token, p.key) : `${albumPhotoUrl(token, p.key)}?dl=1`, filename: photoName(p),
    canDelete: p.mine || album.canManage, caption: t('album.page.by', { name: p.author }), noSave: !canDownload,
    likes: p.likes, liked: p.liked,
  }));
  async function setAllowDownload(allow: boolean) {
    setManageBusy(true);
    try { await api.put(`/albums/${album!.id}/download`, { allow }, { headers }); await load(); }
    catch (err: any) { setError(err.response?.data?.error || t('common.error')); }
    finally { setManageBusy(false); }
  }
  async function deleteAlbum() {
    if (!confirm(t('album.page.deleteConfirm'))) return;
    setManageBusy(true);
    try {
      await api.delete(`/albums/${album!.id}`, { headers });
      navigate(album!.canOpenPlan && album!.planId ? `/dashboard?planId=${encodeURIComponent(album!.planId)}&tab=infos` : loggedIn ? '/dashboard' : '/', { replace: true });
    } catch (err: any) { setError(err.response?.data?.error || t('common.error')); setManageBusy(false); }
  }
  // ZIP de certaines photos (ordinateur) : la liste part d'abord (avec la session de l'organisation s'il y en a une), puis le
  // navigateur télécharge le ZIP lui-même, sans le garder en mémoire
  async function zipPick(ids: string[]) {
    setZipBusy(true); setError('');
    try {
      const { data } = await api.post<{ key: string }>(`/albums/public/${token}/zip`, { ids }, { headers });
      window.location.href = albumZipPickUrl(token, data.key);
      setSaved(markAlbumSaved(album!.id, ids));
    } catch (err: any) { setError(err.response?.data?.error || t('common.error')); }
    finally { setTimeout(() => setZipBusy(false), 1500); }
  }

  // Ce qu'on enregistre : nouvelles photos, photos d'une personne ou sélection (jamais les masquées)
  const groups = new Map<string, number>();
  visible.forEach(p => { if (!p.mine) groups.set(p.author, (groups.get(p.author) ?? 0) + 1); });
  const myVisible = visible.filter(p => p.mine).length;
  const showChips = groups.size + (myVisible ? 1 : 0) >= 2;
  // Personnes encore présentes dans l'album (une personne dont les photos ont disparu est ignorée)
  const picked = [...who].filter(k => (k === 'me' ? myVisible > 0 : groups.has(k)));
  const filter = picked.length ? 'some' : 'all';
  const onlyMe = picked.length === 1 && picked[0] === 'me';
  const matches = (p: (typeof album.photos)[number]) => !picked.length || (p.mine ? picked.includes('me') : picked.includes(p.author));
  // Un toucher ajoute la personne, un second la retire ; « Tout le monde » vide le choix
  const toggleWho = (k: string) => setWho(prev => { const n = new Set(prev); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const pickedNames = picked.map(k => (k === 'me' ? t('album.dl.meInList') : k)).join(', ');
  const shown = ordered.filter(matches);
  // Tri par personne : une section par personne (titre et nombre de photos)
  const sections: { key: string; title?: string; photos: typeof shown }[] = sort === 'person'
    ? shown.reduce((acc, p) => {
        const last = acc[acc.length - 1];
        if (last && last.key.toLowerCase() === p.author.toLowerCase()) last.photos.push(p); else acc.push({ key: p.author, title: p.author, photos: [p] });
        return acc;
      }, [] as { key: string; title?: string; photos: typeof shown }[])
    : [{ key: 'all', photos: shown }];
  const shownVisible = shown.filter(p => !p.hidden);
  // Ce qu'on peut supprimer : ses photos, ou toutes pour l'organisation (masquées comprises)
  const canDelete = (p: (typeof album.photos)[number]) => p.mine || album.canManage;
  const anyDeletable = album.photos.some(canDelete);
  const selectable = (p: (typeof album.photos)[number]) => (canDownload && !p.hidden) || canDelete(p);
  const shownSelectable = shown.filter(selectable);
  const selToDelete = album.photos.filter(p => selected.has(p.id) && canDelete(p)).map(p => p.id);
  const selToSave = visible.filter(p => selected.has(p.id)).map(p => p.id);
  const fresh = visible.filter(p => !p.mine && !saved.has(p.id));
  const zipMode = saveMode === 'zip';
  function startSave(ids: string[]) {
    if (!ids.length) return;
    setSelecting(false); setSelected(new Set());
    if (!zipMode) setSaving(ids); else zipPick(ids);
  }
  function toggleSelect(id: string) {
    setSelected(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }
  const btnPrimary = 'w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-60';
  const chip = (on: boolean) => `shrink-0 px-3 py-1.5 rounded-full text-sm font-semibold border ${on ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`;
  // Inviter les autres à l'album : WhatsApp ou lien copié (texte sans « télécharger » si le téléchargement est coupé)
  const shareText = t(album.allowDownload === false ? 'album.share.textView' : 'album.share.text', { title: album.title, link: albumLink(token) });
  function shareWhatsApp() { window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank'); }
  async function copyLink() {
    try { await navigator.clipboard.writeText(shareText); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* presse-papiers indisponible */ }
  }
  const photosLabel = t('album.card.count', { count: album.photoCount });
  const peopleLabel = t('album.page.people', { count: album.contributorCount });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* En-tête */}
      {/* EvLY.ch tout en haut : les invités arrivent souvent ici sans connaître EvLY */}
      <a href="https://www.evly.ch" target="_blank" rel="noopener" className="block bg-slate-900 text-center text-white text-2xl sm:text-3xl font-extrabold tracking-wide py-3 hover:bg-slate-800" style={{ paddingTop: 'calc(0.75rem + var(--sa-top, 0px))' }}>
        EvLY<span className="text-[#ea5a2b]">.ch</span>
      </a>
      <header className="bg-gradient-to-br from-indigo-600 via-indigo-500 to-rose-500 text-white px-5 pt-6 pb-8">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between gap-3">
            {album.canOpenPlan && album.planId ? (
              <Link to={`/dashboard?planId=${encodeURIComponent(album.planId)}&tab=infos`} className="inline-flex items-center gap-1.5 rounded-full bg-white/20 hover:bg-white/30 px-3.5 py-2 text-sm font-semibold backdrop-blur-sm">
                <ArrowLeft size={16} /> {t('album.page.backToPlan')}
              </Link>
            ) : <span />}
            <Link to="/" className="inline-flex items-center rounded-full bg-white px-3.5 py-1 shadow-sm"><LogoFull light iconSize={24} /></Link>
          </div>
          <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-white/80">📸 {t('album.page.title')}</p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-extrabold leading-tight" style={{ fontFamily: 'Fraunces, serif' }}>{album.title}</h1>
          <p className="mt-2 text-white/90 font-medium">{t('album.page.stats', { photos: photosLabel, people: peopleLabel })}</p>
          <p className="mt-1 text-sm text-white/75">{t('album.page.until', { date: dayFmt().format(new Date(album.expiresAt)) })}</p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pb-32 -mt-5 space-y-4">
        {/* Album tout juste créé depuis /nouvel-album : lien et affiche d'abord */}
        {isNew && album.canManage && (
          <div className="bg-white rounded-2xl shadow-md border-2 border-indigo-200 p-4 space-y-3">
            <p className="text-lg font-extrabold text-slate-900">{t('album.free.welcome')}</p>
            <p className="text-sm text-slate-600">{t('album.free.welcomeText')}</p>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={shareWhatsApp} className="flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl bg-[#25D366] hover:bg-[#1fb855] text-white font-semibold"><MessageCircle size={18} />WhatsApp</button>
              <button onClick={() => setShowPoster(true)} className="flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"><QrCode size={18} />{t('album.free.poster')}</button>
            </div>
            <button onClick={copyLink} className="w-full flex items-center justify-center gap-1.5 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900">
              {copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}{copied ? t('album.page.linkCopied') : t('album.page.copyLink')}
            </button>
          </div>
        )}
        {/* Album sans compte : 100 photos et 3 jours ; un compte gratuit le fait passer à 600 photos et 7 jours, même lien */}
        {album.free && album.canManage && (() => {
          const total = album.total ?? album.photoCount, max = album.maxPhotos ?? 100;
          const near = total >= max * 0.8;
          return (
            <div className={`rounded-2xl border p-4 space-y-2 ${near ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200 shadow-sm'}`}>
              <p className={`text-sm font-semibold ${near ? 'text-amber-900' : 'text-slate-800'}`}>
                {album.full ? t('album.free.fullManager') : near ? t('album.free.soon', { total, max }) : t('album.free.status', { total, max, date: dayFmt().format(new Date(album.expiresAt)) })}
              </p>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full ${near ? 'bg-amber-500' : 'bg-indigo-500'}`} style={{ width: `${Math.min(100, total / max * 100)}%` }} /></div>
              <p className="text-sm text-slate-600">{t('album.free.upsell')}</p>
              <Link to={`/auth?mode=inscription&redirect=${encodeURIComponent(`/album?t=${token}`)}`} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700">
                <Sparkles size={16} />{t('album.free.signup')}
              </Link>
            </div>
          );
        })()}
        {/* Ajouter */}
        <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-4 space-y-3">
          <button onClick={pick} disabled={!!progress || album.full}
            className="w-full flex items-center justify-center gap-2 px-4 py-4 rounded-xl bg-indigo-600 text-white text-lg font-bold shadow hover:bg-indigo-700 disabled:opacity-70">
            {progress ? <Loader2 size={20} className="animate-spin" /> : <Camera size={22} />}
            {progress ? t('album.page.adding', { done: progress.done, total: progress.total }) : t('album.page.add')}
          </button>
          {progress && <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-indigo-500 transition-all" style={{ width: `${progress.done / progress.total * 100}%` }} /></div>}
          <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={e => upload(e.currentTarget)} />
          <input ref={filesInput} type="file" multiple className="hidden" onChange={e => upload(e.currentTarget)} />
          {ANDROID && !progress && !album.full && (
            <button type="button" onClick={() => { setError(''); pickFiles.current = true; if (!album.me && !albumName()) { setAskName(true); return; } filesInput.current?.click(); }}
              className="w-full text-sm font-semibold text-indigo-700 underline underline-offset-2">{t('album.page.fromFiles')}</button>
          )}
          {IN_APP && (
            <div className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-2">
              <p>{t('album.page.inApp')}</p>
              <div className="flex flex-wrap gap-2">
                {ANDROID && <a href={`intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=com.android.chrome;end`} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold">{t('album.page.inAppChrome')}</a>}
                <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* presse-papiers indisponible */ } }}
                  className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 font-bold">{copied ? t('album.page.linkCopied') : t('album.page.copyLink')}</button>
              </div>
            </div>
          )}
          {album.full && !album.canManage && <p className="text-sm text-amber-800 bg-amber-50 rounded-lg px-3 py-2 text-center">{album.free ? t('album.free.full') : t('album.page.full')}</p>}
          {album.myCount > 0 && <p className="text-xs text-slate-500 text-center">{t('album.page.mine', { count: album.myCount })}</p>}
          {failed > 0 && <p className="text-sm text-red-600 text-center">{t('album.page.failed', { count: failed })}</p>}
          {error && <p className="text-sm text-red-600 text-center">{error}</p>}
          {album.canManage && <p className="text-xs text-indigo-700 bg-indigo-50 rounded-lg px-3 py-2">{t('album.page.organiser')}</p>}
          {album.canManage && (
            <div className="border-t border-slate-100 pt-3 space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input type="checkbox" checked={!blocked} disabled={manageBusy} onChange={e => setAllowDownload(e.target.checked)} className="mt-0.5 accent-indigo-600" />
                <span className="text-sm text-slate-800">{t('album.page.allowDownload')}
                  <span className="block text-xs text-slate-500">{t(blocked ? 'album.page.allowDownloadOff' : 'album.page.allowDownloadOn')}</span>
                </span>
              </label>
              <button onClick={() => setShowPoster(true)} className="flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-800">
                <QrCode size={15} />{t('album.free.poster')}
              </button>
              <button onClick={deleteAlbum} disabled={manageBusy} className="flex items-center gap-1.5 text-sm font-semibold text-red-600 hover:text-red-700 disabled:opacity-60">
                <Trash2 size={15} />{t('album.page.deleteAlbum')}
              </button>
            </div>
          )}
          {!album.canManage && blocked && <p className="text-xs text-slate-500 text-center">{t('album.page.viewOnly')}</p>}
        </div>

        {/* Filtre par personne (2026-12-07) : une ou plusieurs personnes ; la grille et l'enregistrement suivent le choix */}
        {showChips && (
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
            <button onClick={() => setWho(new Set())} className={chip(filter === 'all')}>{t('album.dl.everyone')} · {visible.length}</button>
            {myVisible > 0 && <button onClick={() => toggleWho('me')} aria-pressed={picked.includes('me')} className={chip(picked.includes('me'))}>{t('album.dl.me')} · {myVisible}</button>}
            {[...groups.entries()].sort((a, b) => b[1] - a[1]).map(([n, c]) => (
              <button key={n} onClick={() => toggleWho(n)} aria-pressed={picked.includes(n)} className={chip(picked.includes(n))}>{n} · {c}</button>
            ))}
          </div>
        )}

        {/* Enregistrer : nouvelles photos d'abord (sans les siennes ni celles déjà enregistrées ici), une personne, ou un choix */}
        {visible.length > 0 && canDownload && !selecting && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-3 space-y-2">
            {filter === 'all' ? (
              <>
                {fresh.length > 0 ? (
                  <>
                    <button onClick={() => startSave(fresh.map(p => p.id))} disabled={zipBusy} className={btnPrimary}>
                      {zipBusy ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                      {t(zipMode ? 'album.dl.newZip' : 'album.dl.newSave', { count: fresh.length })}
                    </button>
                    <p className="text-xs text-slate-500 text-center">{t('album.dl.newHint')}</p>
                  </>
                ) : (
                  <p className="flex items-center justify-center gap-1.5 text-sm text-emerald-700 font-medium py-1"><CheckCircle2 size={16} />{t('album.dl.upToDate')}</p>
                )}
                {fresh.length !== visible.length && (
                  <button onClick={() => startSave(visible.map(p => p.id))} disabled={zipBusy} className="w-full text-sm text-slate-500 underline underline-offset-2 hover:text-slate-800 py-1">
                    {t(zipMode ? 'album.dl.allZip' : 'album.dl.allSave', { count: visible.length })}
                  </button>
                )}
              </>
            ) : shownVisible.length > 0 && (
              <button onClick={() => startSave(shownVisible.map(p => p.id))} disabled={zipBusy} className={btnPrimary}>
                {zipBusy ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                {onlyMe
                  ? t(zipMode ? 'album.dl.mineZip' : 'album.dl.mineSave', { count: shownVisible.length })
                  : t(zipMode ? 'album.dl.personZip' : 'album.dl.personSave', { count: shownVisible.length, name: pickedNames })}
              </button>
            )}
            <button onClick={() => { setSelecting(true); setSelected(new Set()); }} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50">
              <ListChecks size={18} />{t('album.dl.select')}
            </button>
          </div>
        )}
        {!(visible.length > 0 && canDownload) && anyDeletable && !selecting && (
          <button onClick={() => { setSelecting(true); setSelected(new Set()); }} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50">
            <Trash2 size={18} />{t('album.dl.selectDelete')}
          </button>
        )}
        {/* Le film de la soirée (2026-12-07) : pour tout le monde, dès 3 photos, si le téléchargement est permis */}
        {visible.length >= 3 && canDownload && !selecting && (
          <button onClick={() => setShowFilm(true)} className="w-full flex items-center gap-3 rounded-2xl bg-slate-900 text-white p-4 text-left shadow-md hover:bg-slate-800">
            <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-rose-500 flex items-center justify-center text-xl flex-shrink-0">🎬</span>
            <span className="flex-1 min-w-0">
              <span className="block font-bold">{t('album.film.button')}</span>
              <span className="block text-xs text-slate-300">{t('album.film.buttonHint')}</span>
            </span>
            <ArrowRight size={18} className="text-slate-400" />
          </button>
        )}
        {selecting && <p className="text-sm text-slate-600 text-center">{t(!canDownload ? 'album.dl.selectHintDeleteOnly' : anyDeletable ? 'album.dl.selectHintDelete' : 'album.dl.selectHint')}</p>}

        {/* Tri des photos (2026-12-10) : affichage seulement */}
        {album.photos.length > 1 && !selecting && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-4 px-4">
            <span title={t('album.sort.label')} aria-label={t('album.sort.label')} className="shrink-0 text-slate-400 mr-0.5"><ArrowDownUp size={16} /></span>
            {ALBUM_SORTS.map(s => (
              <button key={s} onClick={() => setSort(s)} aria-pressed={sort === s}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold border ${sort === s ? 'bg-slate-800 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                {t(`album.sort.${s}`)}
              </button>
            ))}
          </div>
        )}
        {/* Photos */}
        {album.photos.length === 0 ? (
          <div className="text-center text-slate-500 py-12 px-6"><Images className="mx-auto mb-3 text-slate-300" size={40} />{t('album.page.empty')}</div>
        ) : (
          <div className="space-y-4">{sections.map(sec => (
          <div key={sec.key}>
            {sec.title && <h3 className="text-sm font-bold text-slate-700 mb-1.5">{sec.title} <span className="font-normal text-slate-400">· {sec.photos.length}</span></h3>}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
            {sec.photos.map(p => {
              const isSel = selected.has(p.id);
              return (
              <div key={p.id} className={`relative aspect-square overflow-hidden rounded-lg bg-slate-200 ${p.hidden ? 'opacity-40' : ''} ${isSel ? 'ring-4 ring-indigo-600 ring-inset' : ''}`}>
                <button onClick={() => selecting ? (selectable(p) && toggleSelect(p.id)) : setViewing(p.id)} className="absolute inset-0" aria-pressed={selecting ? isSel : undefined} aria-label={t('album.page.by', { name: p.author })}>
                  <img src={albumPhotoUrl(token, p.key, true)} alt="" loading="lazy" className={`w-full h-full object-cover transition-transform ${isSel ? 'scale-90 rounded-md' : ''}`}
                    onContextMenu={canDownload ? undefined : e => e.preventDefault()} draggable={canDownload}
                    style={canDownload ? undefined : { WebkitTouchCallout: 'none', userSelect: 'none' }} />
                </button>
                <span className="absolute left-1.5 bottom-1.5 max-w-[60%] truncate rounded bg-black/50 px-1.5 py-0.5 text-[11px] font-semibold text-white pointer-events-none">{p.author}</span>
                {selecting ? (selectable(p) && (
                  <span className="absolute right-1.5 top-1.5 pointer-events-none">
                    {isSel ? <CheckCircle2 size={24} className="text-white fill-indigo-600" /> : <Circle size={24} className="text-white drop-shadow" />}
                  </span>
                )) : (
                  <>
                    <button onClick={() => like(p.id)} aria-pressed={p.liked}
                      className={`absolute right-1 bottom-1 flex items-center gap-0.5 rounded-full px-1.5 py-1 text-[11px] font-bold ${p.liked ? 'bg-rose-500 text-white' : 'bg-black/45 text-white'}`}>
                      <Heart size={13} fill={p.liked ? 'currentColor' : 'none'} />{p.likes > 0 && p.likes}
                    </button>
                    {album.canManage && (
                      <button onClick={() => setHidden(p.id, !p.hidden)} title={p.hidden ? t('album.page.show') : t('album.page.hide')} aria-label={p.hidden ? t('album.page.show') : t('album.page.hide')}
                        className="absolute right-1 top-1 rounded-full bg-black/50 p-1.5 text-white">
                        {p.hidden ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                    )}
                  </>
                )}
                {p.hidden && <span className="absolute left-1.5 top-1.5 rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-bold text-white">{t('album.page.hidden')}</span>}
                {!p.hidden && canDownload && saved.has(p.id) && (
                  <span title={t('album.dl.saved')} className="absolute left-1.5 top-1.5 rounded-full bg-emerald-600 p-0.5 text-white pointer-events-none"><Check size={12} strokeWidth={3} /></span>
                )}
              </div>
              );
            })}
          </div>
          </div>
          ))}</div>
        )}

        {saving && !zipMode && (
          <SavePhotosModal mode={saveMode} title={album.title} onClose={() => setSaving(null)}
            zip={() => zipPick(saving)}
            onSaved={() => setSaved(markAlbumSaved(album.id, saving))}
            load={async () => visible.filter(p => saving.includes(p.id)).map(p => ({ name: photoName(p), fetch: async () => {
              const r = await fetch(albumPhotoUrl(token, p.key)); if (!r.ok) throw new Error(String(r.status)); return r.blob();
            } }))} />
        )}

        {/* Envoyer le lien : en bas de page, après les photos (2026-12-05) */}
        <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-4">
          <p className="text-sm font-semibold text-slate-600 text-center mb-3">{t('album.page.shareTitle')}</p>
          <div className="flex gap-2">
            <button onClick={shareWhatsApp} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl bg-[#25D366] hover:bg-[#1fb855] text-white font-semibold">
              <MessageCircle size={18} />WhatsApp
            </button>
            <button onClick={copyLink} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50">
              {copied ? <Check size={18} className="text-emerald-600" /> : <Copy size={18} />}{copied ? t('album.page.linkCopied') : t('album.page.copyLink')}
            </button>
          </div>
        </div>

        {/* Boucle d'acquisition (2026-12-07) : chaque invité peut créer l'album de sa propre fête, sans compte */}
        {!album.canManage && (
          <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-rose-500 text-white p-5 space-y-2 shadow-md">
            <p className="font-extrabold text-lg">📸 {t('album.viral.title')}</p>
            <p className="text-sm text-white/90">{t('album.viral.text')}</p>
            <Link to="/nouvel-album" className="inline-flex items-center gap-1.5 mt-1 px-4 py-2.5 rounded-xl bg-white text-indigo-700 font-bold hover:bg-indigo-50">
              {t('album.viral.button')}<ArrowRight size={16} />
            </Link>
          </div>
        )}
        {!loggedIn && (
          <div className="rounded-2xl bg-slate-900 text-white p-5 space-y-2">
            <p className="font-bold text-lg">{t('album.page.ctaTitle')}</p>
            <p className="text-sm text-slate-300">{t('album.page.ctaText')}</p>
            <Link to="/auth?mode=inscription" className="inline-block mt-1 px-4 py-2.5 rounded-xl bg-indigo-600 font-bold hover:bg-indigo-500">{t('album.page.ctaButton')}</Link>
          </div>
        )}
        <p className="text-xs text-slate-400 text-center px-4">{t('album.page.privacy')}</p>
      </main>

      {selecting && (
        <div className="fixed inset-x-0 bottom-0 z-40 bg-white border-t border-slate-200 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] px-4 pt-3" style={{ paddingBottom: 'calc(0.75rem + var(--sa-bottom, 0px))' }}>
          <div className="max-w-3xl mx-auto space-y-2">
            <div className="flex items-center justify-between text-sm">
              <button onClick={() => setSelecting(false)} className="font-semibold text-slate-600 hover:text-slate-900">{t('album.dl.cancel')}</button>
              <button onClick={() => setSelected(selected.size === shownSelectable.length ? new Set() : new Set(shownSelectable.map(p => p.id)))} className="font-semibold text-indigo-600">
                {selected.size === shownSelectable.length && shownSelectable.length > 0 ? t('album.dl.selectNone') : t('album.dl.selectAll')}
              </button>
            </div>
            {canDownload && (
              <button onClick={() => startSave(selToSave)} disabled={!selToSave.length || zipBusy} className={btnPrimary}>
                <Download size={18} />{t(zipMode ? 'album.dl.selZip' : 'album.dl.selSave', { count: selToSave.length })}
              </button>
            )}
            {anyDeletable && (
              <button onClick={() => setConfirmDelete(true)} disabled={!selToDelete.length || deleting}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-red-600 font-semibold hover:bg-red-50 disabled:opacity-50">
                <Trash2 size={18} />{t('album.dl.selDelete', { count: selToDelete.length })}
              </button>
            )}
          </div>
        </div>
      )}

      {confirmDelete && (
        <Modal title={t('album.dl.selDelete', { count: selToDelete.length })} onClose={() => !deleting && setConfirmDelete(false)}>
          <div className="space-y-3">
            <p className="text-slate-700">{t('album.dl.selDeleteConfirm', { count: selToDelete.length })}</p>
            {selected.size > selToDelete.length && (
              <p className="text-sm text-amber-700">{t('album.dl.selDeleteSkip', { count: selected.size - selToDelete.length })}</p>
            )}
            <div className="flex gap-2">
              <button onClick={() => setConfirmDelete(false)} disabled={deleting} className="flex-1 py-3 rounded-xl border border-slate-200 font-semibold text-slate-700">{t('album.dl.cancel')}</button>
              <button onClick={() => removeMany(selToDelete)} disabled={deleting} className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 text-white font-bold disabled:opacity-60">
                {deleting ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}{t('album.dl.selDelete', { count: selToDelete.length })}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {askName && (
        <Modal title={t('album.page.namePrompt')} onClose={() => setAskName(false)}>
          <form onSubmit={e => { e.preventDefault(); const n = name.trim(); if (!n) return; saveAlbumName(n.slice(0, 30)); setAskName(false); (pickFiles.current ? filesInput : input).current?.click(); }} className="space-y-3">
            <input autoFocus value={name} maxLength={30} onChange={e => setName(e.target.value)} placeholder={t('album.page.namePrompt')}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <p className="text-sm text-slate-500">{t('album.page.nameHint')}</p>
            <button type="submit" disabled={!name.trim()} className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold disabled:opacity-50">{t('album.page.nameContinue')}</button>
          </form>
        </Modal>
      )}

      {showFilm && (
        <AlbumFilmModal title={album.title} dateLabel={dayFmt().format(new Date(new Date(album.eventEnd).getTime() - 6 * 3600e3))} onClose={() => setShowFilm(false)}
          photos={pickFilmPhotos(visible).map(p => ({ author: p.author, load: async () => {
            const r = await fetch(albumPhotoUrl(token, p.key)); if (!r.ok) throw new Error(String(r.status)); return r.blob();
          } }))} />
      )}
      {showPoster && <AlbumPosterModal album={album} onClose={() => setShowPoster(false)} />}

      {viewing && (
        <PhotoViewer photos={viewerPhotos} startId={viewing} onClose={() => setViewing(null)}
          onDelete={async id => { await remove(id); setViewing(null); }} onLike={like} />
      )}
    </div>
  );
}
