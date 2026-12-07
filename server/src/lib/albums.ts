import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import prisma from './prisma';
import { notifyUser } from './push';
import { STORAGE_DIR } from './storage';
import { APP_URL, FROM_EMAIL, resend } from './mailer';
import { mail } from './emailText';
import { parseLocale } from './i18n';

// Album souvenir d'une soirée (2026-11-23, demande de l'utilisateur, pour sa soirée d'entreprise) : chacun y met ses photos par un
// lien ou un QR code, sans compte ni app. L'album survit au Plan et reste visible 7 jours après la fin de la soirée.
// Photos seulement (pas de vidéos). Fichiers : STORAGE_DIR/albums/<albumId>/<clé>.jpg et <clé>-s.jpg (miniature).

export const ALBUM_KEEP_MS = 7 * 24 * 3600e3;           // 7 jours après la fin de la soirée
export const ALBUM_NOTICE_MS = 3 * 24 * 3600e3;         // prévenir 3 jours avant l'effacement
export const ALBUM_MAX_PHOTOS = 600;                    // par album
// Album sans compte (page /nouvel-album, 2026-12-07, demande de l'utilisateur) : 100 photos et 3 jours après la soirée ; un compte
// gratuit le fait passer à 600 photos et 7 jours, sans changer de lien
export const ALBUM_FREE_MAX_PHOTOS = 100;
export const ALBUM_FREE_KEEP_MS = 3 * 24 * 3600e3;
export const ALBUM_FREE_PER_DAY_PER_IP = 3;              // albums sans compte créés par jour depuis une même adresse internet
export const ALBUM_FREE_MAX_OPEN = 300;                  // albums sans compte ouverts en même temps, sur tout EvLY
export const ALBUM_STANDALONE_MAX_PER_ACCOUNT = 10;      // albums sans événement ouverts en même temps, par compte
export const ALBUM_TITLE_MAX = 100;
export const ALBUM_UPLOAD_MAX_BYTES = 11 * 1024 * 1024; // fichier reçu (l'app réduit déjà la photo ; nginx : 12 Mo)
export const ALBUM_PHOTO_SIZE = 2048;                   // grand côté de la photo gardée
export const ALBUM_THUMB_SIZE = 480;
export const ALBUM_NAME_MAX = 30;

/** Adresse publique d'un album (page /album du site). */
export const albumUrl = (token: string) => `${APP_URL}/album?t=${encodeURIComponent(token)}`;

/** Album encore ouvert d'un Plan, pour les résumés (récapitulatif PDF, « En bref », email de fin) ; null s'il n'y en a pas. */
export async function planAlbumInfo(planId: string, now = new Date()) {
  const a = await prisma.photoAlbum.findUnique({ where: { planId }, select: { token: true, expiresAt: true, _count: { select: { photos: { where: { hidden: false } } } } } });
  if (!a || a.expiresAt <= now) return null;
  return { token: a.token, url: albumUrl(a.token), expiresAt: a.expiresAt, photos: a._count.photos };
}

export const expiresFor = (eventEnd: Date, free = false) => new Date(eventEnd.getTime() + (free ? ALBUM_FREE_KEEP_MS : ALBUM_KEEP_MS));

/** Organisateur sans compte (invité léger) d'un album sans événement : limites réduites */
export async function isFreeAlbum(a: { standalone: boolean; createdById: string | null }): Promise<boolean> {
  if (!a.standalone || !a.createdById) return false;
  const u = await prisma.user.findUnique({ where: { id: a.createdById }, select: { isLight: true } });
  return !!u?.isLight;
}
export const albumMaxPhotos = (free: boolean) => (free ? ALBUM_FREE_MAX_PHOTOS : ALBUM_MAX_PHOTOS);

/**
 * Fin de la soirée d'un album sans événement, d'après sa date (« AAAA-MM-JJ ») : le lendemain vers 6 h (heure suisse).
 * null si la date est invalide, plus vieille de 7 jours ou à plus d'un an.
 */
export function standaloneEventEnd(day: unknown, now = new Date()): Date | null {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const [y, m, d] = day.split('-').map(Number);
  const day0 = new Date(Date.UTC(y, m - 1, d));
  if (day0.getUTCFullYear() !== y || day0.getUTCMonth() !== m - 1 || day0.getUTCDate() !== d) return null;
  const end = new Date(Date.UTC(y, m - 1, d + 1, 5, 0));
  if (end.getTime() < now.getTime() - 7 * 864e5 || end.getTime() > now.getTime() + 366 * 864e5) return null;
  return end;
}

/** Email facultatif de l'organisateur sans compte (vide = aucun) ; undefined si le texte n'est pas une adresse */
export function parseOwnerEmail(v: unknown): string | null | undefined {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v !== 'string') return undefined;
  const e = v.trim().toLowerCase();
  if (!e) return null;
  return e.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : undefined;
}

/** L'organisateur a maintenant un compte : ses albums sans événement passent à 7 jours (et 600 photos, calculé à la lecture) */
export async function upgradeOwnerAlbums(userId: string) {
  const list = await prisma.photoAlbum.findMany({ where: { createdById: userId, standalone: true }, select: { id: true, eventEnd: true, expiresAt: true } });
  for (const a of list) {
    const expiresAt = expiresFor(a.eventEnd);
    if (expiresAt > a.expiresAt) await prisma.photoAlbum.update({ where: { id: a.id }, data: { expiresAt, noticeSentAt: null, ownerNoticeAt: null } });
  }
}

/** Lien public : 24 caractères impossibles à deviner. */
export const newAlbumToken = () => crypto.randomBytes(18).toString('base64url');

/** Jeton d'un album dans une adresse : lettres, chiffres, - et _ seulement. */
export const isAlbumToken = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(v);

/** Identifiant d'appareil (gardé dans le navigateur) : sert à retirer ses propres photos et à compter ses cœurs. */
export const parseDeviceId = (v: unknown): string | null => (typeof v === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(v) ? v : null);

/** Prénom affiché sous la photo (1 à 30 caractères, espaces nettoyés). */
export function parseAuthorName(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const s = v.replace(/\s+/g, ' ').trim();
  return s.length >= 1 && s.length <= ALBUM_NAME_MAX ? s : null;
}

export const albumDir = (albumId: string) => path.join(STORAGE_DIR, 'albums', albumId.replace(/[^a-z0-9]/gi, ''));
export function albumFile(albumId: string, key: string, thumb = false): string {
  if (!/^[0-9a-f-]{36}$/.test(key)) throw new Error('Clé de photo invalide');
  return path.join(albumDir(albumId), `${key}${thumb ? '-s' : ''}.jpg`);
}
export async function removeAlbumDir(albumId: string) { await fs.rm(albumDir(albumId), { recursive: true, force: true }).catch(() => {}); }
export async function removeAlbumPhotoFiles(albumId: string, key: string) {
  await Promise.all([albumFile(albumId, key), albumFile(albumId, key, true)].map(f => fs.rm(f, { force: true }).catch(() => {})));
}

/** Participants d'un Plan avec un compte, qui viennent (ou peut-être) : ceux qu'on prévient. */
// Albums encore ouverts visibles dans la colonne du Cercle et dans « Tous mes événements » (2026-12-01, demande de l'utilisateur :
// une fois l'événement effacé, l'album était difficile à retrouver). Pour les participants (« Je suis in » / « Peut-être », liste
// tenue à jour tant que l'événement existe), la personne qui l'a ouvert et celles qui y ont mis une photo avec leur compte.
export function seesAlbumInList(a: { audienceIds: string[]; createdById: string | null; expiresAt: Date }, userId: string, opts: { memberOfPlan?: boolean; posted?: boolean } = {}, now = new Date()): boolean {
  if (a.expiresAt <= now) return false;
  return a.audienceIds.includes(userId) || a.createdById === userId || !!opts.memberOfPlan || !!opts.posted;
}

export async function planAudience(planId: string): Promise<string[]> {
  const m = await prisma.planMember.findMany({ where: { planId, rsvp: { in: ['in', 'maybe'] }, user: { isLight: false } }, select: { userId: true } });
  return m.map(x => x.userId);
}

/**
 * Tâche horaire (gated comme les autres crons) : suit le Plan tant qu'il existe (date de fin, participants),
 * prévient 3 jours avant l'effacement, puis efface l'album (fichiers d'abord).
 */
export async function albumTick(io: any, now = new Date()) {
  try {
    const live = await prisma.photoAlbum.findMany({ where: { planId: { not: null } }, include: { plan: { select: { id: true, endDate: true } } } });
    for (const a of live) {
      if (!a.plan) continue;
      const audienceIds = await planAudience(a.plan.id);
      const eventEnd = a.plan.endDate, expiresAt = expiresFor(eventEnd);
      const changed = eventEnd.getTime() !== a.eventEnd.getTime() || audienceIds.join() !== a.audienceIds.join();
      if (changed) await prisma.photoAlbum.update({ where: { id: a.id }, data: { eventEnd, expiresAt, audienceIds, ...(expiresAt > a.expiresAt ? { noticeSentAt: null } : {}) } });
    }
    // Prévenir 3 jours avant l'effacement (une seule fois)
    const soon = await prisma.photoAlbum.findMany({ where: { noticeSentAt: null, expiresAt: { gt: now, lte: new Date(now.getTime() + ALBUM_NOTICE_MS) } } });
    for (const a of soon) {
      const claimed = await prisma.photoAlbum.updateMany({ where: { id: a.id, noticeSentAt: null }, data: { noticeSentAt: now } });
      if (!claimed.count) continue;
      const photos = await prisma.albumPhoto.count({ where: { albumId: a.id, hidden: false } });
      if (!photos) continue;
      for (const userId of a.audienceIds) notifyUser(io, userId, { type: 'album', albumToken: a.token, planTitle: a.title, circleId: a.circleId, preview: `📸 L’album « ${a.title} » sera effacé dans 3 jours : télécharge tes photos` });
    }
    // Album sans événement : l'organisateur qui a laissé son email est prévenu la veille de l'effacement (une seule fois)
    const ownerSoon = await prisma.photoAlbum.findMany({ where: { standalone: true, ownerEmail: { not: null }, ownerNoticeAt: null, expiresAt: { gt: now, lte: new Date(now.getTime() + 24 * 3600e3) } } });
    for (const a of ownerSoon) {
      const claimed = await prisma.photoAlbum.updateMany({ where: { id: a.id, ownerNoticeAt: null }, data: { ownerNoticeAt: now } });
      if (!claimed.count) continue;
      const photos = await prisma.albumPhoto.count({ where: { albumId: a.id, hidden: false } });
      if (photos) await sendOwnerAlbumEmail('soon', a, await isFreeAlbum(a)).catch(e => console.error('[album owner email]', e));
    }
    // Effacement
    const gone = await prisma.photoAlbum.findMany({ where: { expiresAt: { lte: now } }, select: { id: true } });
    for (const a of gone) {
      await removeAlbumDir(a.id);
      await prisma.photoAlbum.delete({ where: { id: a.id } }).catch(() => {});
    }
  } catch (e) {
    console.error('[albumTick]', e);
  }
}

/**
 * Email à l'organisateur d'un album sans événement qui a laissé son adresse : « new » à la création (lien de l'album),
 * « soon » la veille de l'effacement. Langue : celle de son compte (invité léger compris).
 */
export async function sendOwnerAlbumEmail(kind: 'new' | 'soon', a: { token: string; title: string; ownerEmail: string | null; createdById: string | null; expiresAt: Date }, free: boolean) {
  if (!a.ownerEmail) return;
  const owner = a.createdById ? await prisma.user.findUnique({ where: { id: a.createdById }, select: { locale: true } }) : null;
  const m = mail(parseLocale(owner?.locale) ?? 'fr');
  const url = albumUrl(a.token);
  const date = new Intl.DateTimeFormat(m.intl, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Zurich' }).format(a.expiresAt);
  const k = kind === 'new' ? 'albumNew' : 'albumSoon';
  const r = await resend.emails.send({
    from: FROM_EMAIL,
    to: a.ownerEmail,
    subject: m.s(`${k}.subject`, { album: a.title }),
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto">
        <h2>${m.t(`${k}.title`, { album: a.title })}</h2>
        <p>${m.t(`${k}.text`, { date })}</p>
        <a href="${url}" style="display:inline-block;padding:12px 24px;background:#ea5a2b;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">${m.t(`${k}.button`)}</a>
        <p style="color:#64748b;font-size:13px;margin-top:16px"><a href="${url}" style="color:#64748b">${url}</a></p>
        ${free ? `<p style="background:#fff7ed;border-radius:8px;padding:12px;font-size:14px">${m.t(`${k}.free`)}</p>` : ''}
        ${kind === 'new' ? `<p style="color:#64748b;font-size:13px">${m.t('albumNew.manage')}</p>` : ''}
        <p style="color:#94a3b8;font-size:12px">${m.t('albumNew.why')}</p>
      </div>`,
  });
  if (r.error) console.error('[album owner email]', r.error);
}

// Nom d'une photo téléchargée (2026-12-07, demande de l'utilisateur : le prénom seul ne disait pas de quelle soirée elle venait) :
// « Mariage de Léa et Tom - Julie - 003.jpg ». Le numéro = place de la photo dans l'album, par ordre d'arrivée (masquées comprises),
// le même pour tout le monde. Miroir client : albumPhotoName de client/src/lib/album.ts.
// Lettres (accents compris), chiffres, espaces et ponctuation simple seulement : emojis et symboles retirés (ZIP sous Windows,
// galeries Android, anciennes apps) ; ni point ni espace en fin de nom (refusés par Windows).
const cleanFilePart = (s: string, max: number) => s.normalize('NFC').replace(/[’‘ʼ`´]/g, "'")
  .replace(/[^\p{L}\p{M}\p{N} \-_.,'()&!+]/gu, ' ')
  .replace(/\s+/g, ' ').trim().slice(0, max).replace(/[ .]+$/, '').trim();
/** Nom du ZIP de l'album : « Mariage de Léa et Tom - album.zip ». */
export function albumZipName(title: string): string {
  return `${cleanFilePart(title, 60) || 'Album'} - album.zip`;
}

export function albumPhotoName(title: string, author: string, n: number): string {
  return `${cleanFilePart(title, 60) || 'Album'} - ${cleanFilePart(author, 30) || 'Photo'} - ${String(n).padStart(3, '0')}.jpg`;
}

/** Numéro de chaque photo de l'album (id → 1, 2, 3… par ordre d'arrivée). */
export async function albumPhotoNumbers(albumId: string): Promise<Map<string, number>> {
  const all = await prisma.albumPhoto.findMany({ where: { albumId }, select: { id: true }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
  return new Map(all.map((p, i) => [p.id, i + 1]));
}

/** En-tête Content-Disposition d'un téléchargement (noms accentués compris). */
export function attachmentHeader(name: string): string {
  const encoded = encodeURIComponent(name).replace(/'/g, '%27');
  const ascii = name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7e]/g, '_').replace(/"/g, '_');
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}
