import { Router, Request } from 'express';
import multer from 'multer';
import fs from 'fs/promises';
import crypto from 'crypto';
import sharp from 'sharp';
import { readablePhoto } from '../lib/heic';
import { findExifDate, readExifDate, takenAtFrom } from '../lib/exifDate';
import archiver from 'archiver';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import prisma from '../lib/prisma';
import { requireAuth, AuthRequest, verifySessionToken } from '../middleware/auth';
import { isSessionCurrent } from '../lib/sessions';
import { getPlanAccess } from '../lib/planAccess';
import { isCircleManager } from '../lib/circleRoles';
import { notifyUser } from '../lib/push';
import { diskTooFull } from '../lib/capsule';
import { cleanFirstName, createLightUser, makeLightToken, readLightUser } from '../lib/lightGuest';
import { getOrCreatePersonalCircle } from '../lib/express';
import { requestLocale } from '../lib/i18n';
import { countFunnel } from '../lib/funnel';
import {
  seesAlbumInList, isFreeAlbum, albumMaxPhotos, standaloneEventEnd, parseOwnerEmail, sendOwnerAlbumEmail,
  ALBUM_FREE_MAX_OPEN, ALBUM_FREE_PER_DAY_PER_IP, ALBUM_STANDALONE_MAX_PER_ACCOUNT, ALBUM_TITLE_MAX, ALBUM_FREE_MAX_PHOTOS,
  ALBUM_MAX_PHOTOS, ALBUM_PHOTO_SIZE, ALBUM_THUMB_SIZE, ALBUM_UPLOAD_MAX_BYTES, albumDir, albumFile, expiresFor,
  isAlbumToken, newAlbumToken, parseAuthorName, parseDeviceId, planAudience, removeAlbumDir, removeAlbumPhotoFiles,
  albumPhotoName, albumPhotoNumbers, albumZipName, attachmentHeader,
} from '../lib/albums';

// Album souvenir (lib/albums.ts), sur /api/albums. Partie publique (/public/:token, /files/:token/…) sans compte : on y entre par
// le lien ou le QR code ; partie connectée pour l'organisation (créer depuis le Plan, nouveau lien, supprimer). Hors du routeur des
// Plans : l'album vit 7 jours après la soirée, alors que le Plan est effacé 24 h après sa fin.
const router = Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: ALBUM_UPLOAD_MAX_BYTES, files: 1 } });
const uploadOne = (req: any, res: any, next: any) => upload.single('photo')(req, res, (err: any) => {
  if (err?.code === 'LIMIT_FILE_SIZE') { res.status(400).json({ error: 'Photo trop lourde' }); return; }
  if (err) { next(err); return; }
  next();
});
// Envois sans compte : au plus 120 photos par 30 minutes et par connexion (une soirée entière d'un téléphone passe largement)
// Envois : compté par téléphone (2026-12-02) — avant, 120 par demi-heure et par adresse internet, or tous les téléphones d'une salle
// sur le même Wi-Fi partagent la même adresse : toute la soirée était bloquée après 120 photos. La limite par adresse reste, très haute,
// seulement contre les abus.
const LIMIT_MESSAGE = { error: 'Trop de photos envoyées en peu de temps : réessaie dans quelques minutes' };
const ipUploadLimiter = rateLimit({ windowMs: 30 * 60 * 1000, limit: 1500, standardHeaders: true, legacyHeaders: false, message: LIMIT_MESSAGE });
const deviceUploadLimiter = rateLimit({
  windowMs: 30 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false, message: LIMIT_MESSAGE,
  keyGenerator: req => { const d = parseDeviceId(req.headers['x-album-device']); return d ? `d:${d}` : `ip:${ipKeyGenerator(req.ip ?? '')}`; },
});


// Personne connectée, si la requête porte une session valable (sinon null : l'album reste ouvert sans compte)
async function optionalUser(req: Request): Promise<string | null> {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return null;
  const p = verifySessionToken(token);
  if (!p || p.light) return null;
  return (await isSessionCurrent(p.userId, p.sv)) ? p.userId : null;
}

// Prénom (sinon pseudo) d'une personne connectée : utilisé à la place du prénom demandé aux personnes sans compte
async function accountName(userId: string | null): Promise<string | null> {
  if (!userId) return null;
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { firstName: true, pseudo: true } });
  return u ? (u.firstName?.trim() || u.pseudo).slice(0, 30) : null;
}

type Album = NonNullable<Awaited<ReturnType<typeof byToken>>>;
const byToken = (token: unknown) => (isAlbumToken(token) ? prisma.photoAlbum.findUnique({ where: { token }, include: { plan: { select: { id: true, creatorId: true } } } }) : Promise.resolve(null));

async function canManage(userId: string | null, a: { createdById: string | null; circleId: string; plan: { creatorId: string } | null }) {
  if (!userId) return false;
  return a.createdById === userId || a.plan?.creatorId === userId || isCircleManager(userId, a.circleId);
}

// Organisateur sans compte d'un album sans événement (2026-12-07) : reconnu par son jeton d'invité léger (en-tête x-album-owner)
async function lightOwnerId(req: Request): Promise<string | null> {
  const l = await readLightUser(req.headers['x-album-owner']);
  return l?.id ?? null;
}
/** Organisation de l'album : compte connecté qui le gère, ou organisateur sans compte qui l'a créé */
async function isManager(req: Request, a: { createdById: string | null; circleId: string; plan: { creatorId: string } | null }) {
  if (await canManage(await optionalUser(req), a)) return true;
  const l = a.createdById ? await lightOwnerId(req) : null;
  return !!l && l === a.createdById;
}

// GET /api/albums/files/:token/:file — photo (<clé>.jpg) ou miniature (<clé>-s.jpg), sans session (balises <img>)
router.get('/files/:token/:file', async (req, res) => {
  const m = /^([0-9a-f-]{36})(-s)?\.jpg$/.exec(req.params.file);
  const a = m ? await byToken(req.params.token) : null;
  if (!m || !a) { res.status(404).end(); return; }
  const photo = await prisma.albumPhoto.findUnique({ where: { key: m[1] }, select: { id: true, albumId: true, authorName: true } });
  if (!photo || photo.albumId !== a.id) { res.status(404).end(); return; }
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.type('image/jpeg');
  if (req.query.dl) {
    // Téléchargement coupé par l'organisation : refusé, sauf à l'organisation elle-même (session dans l'en-tête)
    if (!a.allowDownload && !(await isManager(req, a))) { res.status(403).json({ error: 'Le téléchargement des photos est désactivé pour cet album' }); return; }
    const n = (await albumPhotoNumbers(a.id)).get(photo.id) ?? 1;
    res.setHeader('Content-Disposition', attachmentHeader(albumPhotoName(a.title, photo.authorName, n)));
  }
  res.sendFile(albumFile(a.id, m[1], !!m[2]), err => { if (err && !res.headersSent) res.status(404).end(); });
});

// GET /api/albums/public/:token — l'album (en-tête x-album-device : l'appareil, pour « mes photos » et « mes cœurs »)
router.get('/public/:token', async (req, res) => {
  const a = await byToken(req.params.token);
  if (!a || a.expiresAt <= new Date()) { res.status(404).json({ error: 'Album introuvable' }); return; }
  const device = parseDeviceId(req.headers['x-album-device']);
  const me = await optionalUser(req);
  const manager = await isManager(req, a);
  const free = await isFreeAlbum(a);
  const max = albumMaxPhotos(free);
  // Personne connectée qui voit le Plan : bouton « Retour au Plan » ; son prénom remplace la question du prénom
  const [access, myName] = await Promise.all([me && a.planId ? getPlanAccess(me, a.planId) : null, accountName(me)]);
  const photos = await prisma.albumPhoto.findMany({
    where: { albumId: a.id, ...(manager ? {} : { hidden: false }) }, orderBy: { createdAt: 'desc' },
    include: { likes: { select: { deviceId: true } } },
  });
  const numbers = await albumPhotoNumbers(a.id);
  const myCount = device ? photos.filter(p => p.deviceId === device).length : 0;
  const total = manager ? photos.length : await prisma.albumPhoto.count({ where: { albumId: a.id } }); // masquées comprises, comme à l'envoi
  res.json({
    id: a.id, title: a.title, token: a.token, eventEnd: a.eventEnd, expiresAt: a.expiresAt, planId: a.planId, canManage: manager,
    allowDownload: a.allowDownload, canDownload: a.allowDownload || manager,
    photoCount: photos.filter(p => !p.hidden).length,
    contributorCount: new Set(photos.filter(p => !p.hidden).map(p => p.deviceId)).size,
    myCount,
    // Plus de limite par personne (2026-12-06) : seulement les places restantes dans l'album (les apps installées calculent maxPerDevice − myCount)
    maxPerDevice: myCount + Math.max(0, max - total),
    full: total >= max,
    // Album sans compte (2026-12-07) : 100 photos et 3 jours ; maxPhotos / total pour l'encadré « Crée ton compte »
    free, maxPhotos: max, total, standalone: a.standalone,
    canOpenPlan: !!access?.canView, me: myName ? { name: myName } : null,
    photos: photos.map(p => ({
      id: p.id, key: p.key, width: p.width, height: p.height, author: p.authorName, createdAt: p.createdAt, takenAt: p.takenAt, hidden: p.hidden, n: numbers.get(p.id),
      likes: p.likes.length, liked: !!device && p.likes.some(l => l.deviceId === device), mine: !!device && p.deviceId === device,
    })),
  });
});

// POST /api/albums/public/:token/photos — ajouter une photo (multipart : photo, name ; en-tête x-album-device)
router.post('/public/:token/photos', ipUploadLimiter, deviceUploadLimiter, uploadOne, async (req, res) => {
  const a = await byToken(req.params.token);
  if (!a || a.expiresAt <= new Date()) { res.status(404).json({ error: 'Album introuvable' }); return; }
  const device = parseDeviceId(req.headers['x-album-device']);
  const userId = await optionalUser(req);
  // Compte connecté : son prénom (pas celui du formulaire) ; sans compte : le prénom indiqué
  const name = (await accountName(userId)) ?? parseAuthorName(req.body?.name);
  if (!device) { res.status(400).json({ error: 'Appareil inconnu : recharge la page' }); return; }
  if (!name) { res.status(400).json({ error: 'Indique ton prénom' }); return; }
  const f = (req as any).file as { buffer: Buffer; mimetype: string } | undefined;
  if (!f || !f.mimetype.startsWith('image/')) { res.status(400).json({ error: 'Seules les photos sont acceptées' }); return; }
  const total = await prisma.albumPhoto.count({ where: { albumId: a.id } });
  const free = await isFreeAlbum(a);
  if (total >= albumMaxPhotos(free)) {
    res.status(400).json({ error: free ? 'L’album est plein (100 photos). L’organisateur peut l’agrandir en créant son compte gratuit.' : 'L’album est plein' }); return;
  }
  if (await diskTooFull()) { res.status(507).json({ error: 'L’album est momentanément plein, réessaie plus tard' }); return; }
  let big: { data: Buffer; info: { width: number; height: number } }, small: Buffer;
  let takenAt: Date | null = null;
  try {
    // Photo refaite par le serveur : redressée, 2048 px au plus, JPEG, sans métadonnées (position GPS comprise)
    const base = sharp(await readablePhoto(f.buffer), { limitInputPixels: 60_000_000 }).rotate();
    // Date de prise de vue : lue dans la photo si elle a encore ses métadonnées, sinon celle que le téléphone a lue avant de la réduire
    const exif = (await base.metadata().catch(() => null))?.exif;
    takenAt = (exif ? takenAtFrom(readExifDate(exif)) : null) ?? takenAtFrom(findExifDate(f.buffer))
      ?? takenAtFrom({ date: req.body?.takenAt, offset: req.body?.takenOffset });
    big = await base.clone().resize({ width: ALBUM_PHOTO_SIZE, height: ALBUM_PHOTO_SIZE, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toBuffer({ resolveWithObject: true });
    small = await base.clone().resize({ width: ALBUM_THUMB_SIZE, height: ALBUM_THUMB_SIZE, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 72, mozjpeg: true }).toBuffer();
  } catch (e) {
    console.error('[album photo]', (e as Error).message);
    res.status(400).json({ error: 'Cette photo n’a pas pu être lue' }); return;
  }
  const key = crypto.randomUUID();
  await fs.mkdir(albumDir(a.id), { recursive: true });
  await fs.writeFile(albumFile(a.id, key), big.data, { mode: 0o640 });
  await fs.writeFile(albumFile(a.id, key, true), small, { mode: 0o640 });
  const p = await prisma.albumPhoto.create({
    data: { albumId: a.id, key, width: big.info.width, height: big.info.height, size: big.data.length, authorName: name, authorId: userId, deviceId: device, takenAt },
  });
  res.json({ id: p.id, key: p.key, width: p.width, height: p.height });
});

// DELETE /api/albums/public/:token/photos/:id — retirer sa photo (même appareil) ou, pour l'organisation, n'importe laquelle
router.delete('/public/:token/photos/:id', async (req, res) => {
  const a = await byToken(req.params.token);
  const p = a ? await prisma.albumPhoto.findUnique({ where: { id: req.params.id } }) : null;
  if (!a || !p || p.albumId !== a.id) { res.status(404).json({ error: 'Photo introuvable' }); return; }
  const device = parseDeviceId(req.headers['x-album-device']);
  if (!(device && device === p.deviceId) && !(await isManager(req, a))) { res.status(403).json({ error: 'Seule la personne qui a ajouté la photo peut la retirer' }); return; }
  await removeAlbumPhotoFiles(a.id, p.key);
  await prisma.albumPhoto.delete({ where: { id: p.id } });
  res.json({ ok: true });
});

// PUT /api/albums/public/:token/photos/:id/hidden {hidden} — masquer / réafficher (organisation)
router.put('/public/:token/photos/:id/hidden', async (req, res) => {
  const a = await byToken(req.params.token);
  const p = a ? await prisma.albumPhoto.findUnique({ where: { id: req.params.id }, select: { id: true, albumId: true } }) : null;
  if (!a || !p || p.albumId !== a.id) { res.status(404).json({ error: 'Photo introuvable' }); return; }
  if (!(await isManager(req, a))) { res.status(403).json({ error: 'Réservé à l’organisation' }); return; }
  await prisma.albumPhoto.update({ where: { id: p.id }, data: { hidden: req.body?.hidden === true } });
  res.json({ ok: true });
});

// POST /api/albums/public/:token/photos/:id/like — cœur (bascule, un par appareil)
router.post('/public/:token/photos/:id/like', async (req, res) => {
  const a = await byToken(req.params.token);
  const p = a ? await prisma.albumPhoto.findUnique({ where: { id: req.params.id }, select: { id: true, albumId: true } }) : null;
  const device = parseDeviceId(req.headers['x-album-device']);
  if (!a || !p || p.albumId !== a.id || !device) { res.status(404).json({ error: 'Photo introuvable' }); return; }
  const where = { photoId_deviceId: { photoId: p.id, deviceId: device } };
  const had = await prisma.albumPhotoLike.findUnique({ where });
  if (had) await prisma.albumPhotoLike.delete({ where }); else await prisma.albumPhotoLike.create({ data: { photoId: p.id, deviceId: device } }).catch(() => {});
  res.json({ liked: !had, likes: await prisma.albumPhotoLike.count({ where: { photoId: p.id } }) });
});

// GET /api/albums/public/:token/zip — toutes les photos visibles en ZIP
// Seulement certaines photos (2026-12-07 : nouvelles photos, photos d'une personne ou sélection, pour ne pas retélécharger ce
// qu'on a déjà) : POST de la liste, qui renvoie une clé valable 10 minutes, puis GET …/zip?k=<clé> téléchargé par le navigateur
// (la liste ne tient pas dans une adresse, et la CSP du site interdit d'envoyer un formulaire à l'API).
const zipRequests = new Map<string, { albumId: string; ids: string[]; manager: boolean; until: number }>();
const ZIP_REQUEST_MS = 10 * 60_000;

router.post('/public/:token/zip', async (req, res) => {
  const a = await byToken(req.params.token);
  if (!a || a.expiresAt <= new Date()) { res.status(404).json({ error: 'Album introuvable' }); return; }
  const manager = await isManager(req, a);
  if (!a.allowDownload && !manager) { res.status(403).json({ error: 'Le téléchargement des photos est désactivé pour cet album' }); return; }
  const raw = req.body?.ids;
  const ids = [...new Set((Array.isArray(raw) ? raw : []).filter((x): x is string => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x)))].slice(0, ALBUM_MAX_PHOTOS);
  if (!ids.length) { res.status(400).json({ error: 'Aucune photo choisie' }); return; }
  const now = Date.now();
  for (const [k, v] of zipRequests) if (v.until < now) zipRequests.delete(k);
  if (zipRequests.size > 2000) { res.status(429).json({ error: 'Trop de demandes, réessaie dans quelques minutes.' }); return; }
  const key = crypto.randomBytes(18).toString('base64url');
  zipRequests.set(key, { albumId: a.id, ids, manager, until: now + ZIP_REQUEST_MS });
  res.json({ key });
});

router.get('/public/:token/zip', async (req, res) => {
  const a = await byToken(req.params.token);
  if (!a || a.expiresAt <= new Date()) { res.status(404).json({ error: 'Album introuvable' }); return; }
  const k = typeof req.query.k === 'string' ? req.query.k : '';
  const pick = k ? zipRequests.get(k) : undefined;
  if (k && (!pick || pick.albumId !== a.id || pick.until < Date.now())) { res.status(404).json({ error: 'Lien de téléchargement expiré, réessaie' }); return; }
  if (!a.allowDownload && !pick?.manager && !(await isManager(req, a))) { res.status(403).json({ error: 'Le téléchargement des photos est désactivé pour cet album' }); return; }
  const photos = await prisma.albumPhoto.findMany({
    where: { albumId: a.id, hidden: false, ...(pick ? { id: { in: pick.ids } } : {}) }, orderBy: { createdAt: 'asc' },
  });
  if (!photos.length) { res.status(404).json({ error: 'Aucune photo dans l’album' }); return; }
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', attachmentHeader(albumZipName(a.title)));
  const archive = archiver('zip', { store: true });
  archive.on('error', err => { console.error('[album zip]', err); res.destroy(err); });
  archive.pipe(res);
  const numbers = await albumPhotoNumbers(a.id);
  photos.forEach((p, i) => archive.file(albumFile(a.id, p.key), { name: albumPhotoName(a.title, p.authorName, numbers.get(p.id) ?? i + 1) }));
  await archive.finalize();
});

// POST /api/albums/new { title, date: 'AAAA-MM-JJ', firstName?, email? } — album sans événement (page /nouvel-album, 2026-12-07).
// Avec un compte : 600 photos, 7 jours, rangé dans son Cercle personnel. Sans compte : un organisateur léger (comme « Organiser une
// sortie »), 100 photos, 3 jours ; un seul album sans compte en cours par appareil (jeton x-album-owner), 3 par jour et par
// adresse internet, et un plafond sur tout EvLY.
const newAlbumLimiter = rateLimit({
  windowMs: 24 * 3600e3, limit: ALBUM_FREE_PER_DAY_PER_IP, standardHeaders: true, legacyHeaders: false, skipFailedRequests: true,
  message: { error: 'Tu as déjà créé 3 albums sans compte aujourd’hui. Crée ton compte gratuit pour en ouvrir d’autres.' },
});
router.post('/new', async (req, res, next) => { if (await optionalUser(req)) return next(); return newAlbumLimiter(req, res, next); }, async (req, res) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.replace(/\s+/g, ' ').trim() : '';
    if (!title || title.length > ALBUM_TITLE_MAX) { res.status(400).json({ error: 'Donne un nom à ton album (100 caractères au plus)' }); return; }
    const eventEnd = standaloneEventEnd(req.body?.date);
    if (!eventEnd) { res.status(400).json({ error: 'Choisis la date de la soirée' }); return; }
    const email = parseOwnerEmail(req.body?.email);
    if (email === undefined) { res.status(400).json({ error: 'Adresse email invalide' }); return; }
    const now = new Date();
    const userId = await optionalUser(req);
    let ownerId: string, lightToken: string | undefined;
    if (userId) {
      const open = await prisma.photoAlbum.count({ where: { createdById: userId, standalone: true, expiresAt: { gt: now } } });
      if (open >= ALBUM_STANDALONE_MAX_PER_ACCOUNT) { res.status(409).json({ error: 'Tu as déjà 10 albums ouverts : attends qu’un album soit effacé pour en créer un autre' }); return; }
      ownerId = userId;
    } else {
      let light = await readLightUser(req.headers['x-album-owner']);
      if (light) {
        const open = await prisma.photoAlbum.findFirst({ where: { createdById: light.id, standalone: true, expiresAt: { gt: now } }, select: { token: true } });
        if (open) { res.status(409).json({ error: 'Tu as déjà un album sans compte en cours. Crée ton compte gratuit pour en ouvrir d’autres.', token: open.token, needAccount: true }); return; }
      }
      const owners = await prisma.photoAlbum.findMany({ where: { standalone: true, expiresAt: { gt: now } }, select: { createdById: true } });
      const ids = owners.map(o => o.createdById).filter((x): x is string => !!x);
      if (ids.length >= ALBUM_FREE_MAX_OPEN && await prisma.user.count({ where: { id: { in: ids }, isLight: true } }) >= ALBUM_FREE_MAX_OPEN) {
        res.status(503).json({ error: 'Trop d’albums sans compte sont ouverts en ce moment. Crée ton compte gratuit pour ouvrir le tien.', needAccount: true }); return;
      }
      if (!light) {
        const firstName = cleanFirstName(req.body?.firstName);
        if (!firstName) { res.status(400).json({ error: 'Indique ton prénom (30 caractères maximum)' }); return; }
        light = await createLightUser(firstName);
      }
      await prisma.user.update({ where: { id: light.id }, data: { locale: requestLocale(req) } }).catch(() => {});
      ownerId = light.id;
      lightToken = makeLightToken(light);
    }
    const free = !userId;
    const expiresAt = expiresFor(eventEnd, free);
    if (expiresAt.getTime() < now.getTime() + 3600e3) { res.status(400).json({ error: 'Cette date est trop ancienne' }); return; }
    const circle = await getOrCreatePersonalCircle(ownerId, requestLocale(req));
    const a = await prisma.photoAlbum.create({
      data: {
        standalone: true, circleId: circle.id, title, token: newAlbumToken(), createdById: ownerId, eventEnd, expiresAt,
        audienceIds: userId ? [userId] : [], ownerEmail: free ? email : null,
      },
    });
    countFunnel(free ? 'funnel_album_free' : 'funnel_album_account');
    res.json({ token: a.token, lightToken, free, maxPhotos: free ? ALBUM_FREE_MAX_PHOTOS : ALBUM_MAX_PHOTOS, expiresAt: a.expiresAt });
    if (a.ownerEmail) sendOwnerAlbumEmail('new', a, free).catch(e => console.error('[album owner email]', e));
  } catch (e) {
    console.error('[album new]', e);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Organisation de l'album (compte connecté ou organisateur sans compte) : nouveau lien, téléchargement, suppression
async function ownAlbum(req: Request, res: any) {
  const a = await prisma.photoAlbum.findUnique({ where: { id: req.params.id }, include: { plan: { select: { id: true, creatorId: true } } } });
  if (!a) { res.status(404).json({ error: 'Album introuvable' }); return null; }
  if (!(await isManager(req, a))) { res.status(403).json({ error: 'Réservé à l’organisation' }); return null; }
  return a;
}

// POST /api/albums/:id/token — nouveau lien (l'ancien lien et l'ancien QR code ne marchent plus)
router.post('/:id/token', async (req, res) => {
  const a = await ownAlbum(req, res);
  if (!a) return;
  const b = await prisma.photoAlbum.update({ where: { id: a.id }, data: { token: newAlbumToken() } });
  res.json({ album: shapeOwn(b, await prisma.albumPhoto.count({ where: { albumId: b.id, hidden: false } })) });
});

// PUT /api/albums/:id/download { allow } — permettre ou non le téléchargement des photos (organisation, 2026-12-01)
router.put('/:id/download', async (req, res) => {
  const a = await ownAlbum(req, res);
  if (!a) return;
  if (typeof req.body?.allow !== 'boolean') { res.status(400).json({ error: 'Valeur invalide' }); return; }
  await prisma.photoAlbum.update({ where: { id: a.id }, data: { allowDownload: req.body.allow } });
  res.json({ ok: true, allowDownload: req.body.allow });
});

// DELETE /api/albums/:id — supprimer l'album et toutes ses photos
router.delete('/:id', async (req, res) => {
  const a = await ownAlbum(req, res);
  if (!a) return;
  await removeAlbumDir(a.id);
  await prisma.photoAlbum.delete({ where: { id: a.id } });
  res.json({ ok: true });
});

const shapeOwn = (a: { id: string; token: string; expiresAt: Date; title: string }, count: number) => ({ id: a.id, token: a.token, expiresAt: a.expiresAt, title: a.title, photoCount: count });

// ---------------------------------------------------------------- organisation (connectée)
router.use(requireAuth as any);


// GET /api/albums/circle/:circleId et /api/albums/mine — albums encore ouverts (7 jours après l'événement), même une fois
// l'événement effacé : colonne du Cercle et « Tous mes événements » (2026-12-01, seesAlbumInList)
async function myAlbums(userId: string, where: object) {
  const now = new Date();
  const list = await prisma.photoAlbum.findMany({ where: { ...where, expiresAt: { gt: now } }, orderBy: { eventEnd: 'desc' } });
  if (!list.length) return [];
  const planIds = list.map(a => a.planId).filter((x): x is string => !!x);
  const [members, posted, counts] = await Promise.all([
    prisma.planMember.findMany({ where: { userId, planId: { in: planIds }, rsvp: { in: ['in', 'maybe'] } }, select: { planId: true } }),
    prisma.albumPhoto.findMany({ where: { authorId: userId, albumId: { in: list.map(a => a.id) } }, select: { albumId: true }, distinct: ['albumId'] }),
    prisma.albumPhoto.groupBy({ by: ['albumId'], where: { albumId: { in: list.map(a => a.id) }, hidden: false }, _count: { _all: true } }),
  ]);
  const inPlan = new Set(members.map(m => m.planId)), mine = new Set(posted.map(p => p.albumId));
  const count = new Map(counts.map(c => [c.albumId, c._count._all]));
  return list
    .filter(a => seesAlbumInList(a, userId, { memberOfPlan: !!a.planId && inPlan.has(a.planId), posted: mine.has(a.id) }, now))
    .map(a => ({ id: a.id, token: a.token, title: a.title, eventEnd: a.eventEnd, expiresAt: a.expiresAt, planId: a.planId, circleId: a.circleId, photoCount: count.get(a.id) ?? 0 }));
}

router.get('/circle/:circleId', async (req: AuthRequest, res) => {
  const member = await prisma.circleMember.findUnique({ where: { userId_circleId: { userId: req.userId!, circleId: req.params.circleId } }, select: { userId: true } });
  if (!member) { res.json([]); return; }
  res.json(await myAlbums(req.userId!, { circleId: req.params.circleId }));
});

router.get('/mine', async (req: AuthRequest, res) => {
  res.json(await myAlbums(req.userId!, {}));
});

// GET /api/albums/plan/:planId — l'album de l’événement (carte de l'onglet Infos)
router.get('/plan/:planId', async (req: AuthRequest, res) => {
  const access = await getPlanAccess(req.userId!, req.params.planId);
  if (!access?.canView) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  const plan = access.plan;
  const manager = plan.creatorId === req.userId || await isCircleManager(req.userId!, plan.circleId);
  const a = await prisma.photoAlbum.findUnique({ where: { planId: plan.id } });
  const count = a ? await prisma.albumPhoto.count({ where: { albumId: a.id, hidden: false } }) : 0;
  res.json({ album: a ? shapeOwn(a, count) : null, canCreate: manager && !a, canManage: manager });
});

// POST /api/albums/plan/:planId — ouvrir l'album (créateur de l’événement, organisateurs du Cercle)
router.post('/plan/:planId', async (req: AuthRequest, res) => {
  const access = await getPlanAccess(req.userId!, req.params.planId);
  if (!access?.canView) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  const plan = await prisma.plan.findUnique({ where: { id: access.plan.id }, select: { id: true, title: true, circleId: true, creatorId: true, endDate: true } });
  if (!plan) { res.status(404).json({ error: 'Événement introuvable' }); return; }
  if (!(plan.creatorId === req.userId || await isCircleManager(req.userId!, plan.circleId))) { res.status(403).json({ error: 'Réservé au créateur de l’événement et aux organisateurs du Cercle' }); return; }
  if (await prisma.photoAlbum.findUnique({ where: { planId: plan.id }, select: { id: true } })) { res.status(409).json({ error: 'Cet événement a déjà un album' }); return; }
  const audienceIds = await planAudience(plan.id);
  const a = await prisma.photoAlbum.create({
    data: { planId: plan.id, circleId: plan.circleId, title: plan.title, token: newAlbumToken(), createdById: req.userId!, eventEnd: plan.endDate, expiresAt: expiresFor(plan.endDate), audienceIds },
  });
  res.json({ album: shapeOwn(a, 0) });
  // Les participants sont prévenus (app + push), comme une activité de l’événement (rubrique Infos)
  const io = req.app.get('io');
  for (const userId of audienceIds) if (userId !== req.userId) {
    notifyUser(io, userId, { type: 'plan_activity', planId: plan.id, planTitle: plan.title, circleId: plan.circleId, tab: 'infos', preview: `📸 @${req.pseudo} a ouvert l’album souvenir : ajoute tes photos`, from: req.pseudo, actorId: req.userId });
  }
});

export default router;
