// Photos HEIC / HEIF (2026-12-10) : sharp (binaires précompilés) ne lit pas le HEIC des téléphones (codec HEVC), et Chrome sur Android
// ne sait pas le réduire avant l'envoi. Le serveur le convertit donc en JPEG avec heif-convert (paquet libheif-examples, décodeur
// libde265), puis la photo suit le chemin habituel (sharp : redressée, réduite, sans métadonnées).
import { execFile } from 'child_process';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';

// Marques HEIF connues dans la boîte « ftyp » (octets 4 à 12 du fichier)
const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs', 'mif1', 'msf1']);

/** Le fichier est-il un HEIC / HEIF (d'après son contenu, pas son nom ni son type) ? L'AVIF, que sharp lit, n'est pas compté. */
export function isHeif(buf: Buffer): boolean {
  if (buf.length < 12 || buf.toString('latin1', 4, 8) !== 'ftyp') return false;
  const major = buf.toString('latin1', 8, 12);
  if (major === 'avif' || major === 'avis') return false;
  if (HEIF_BRANDS.has(major)) return true;
  // marques compatibles, après la version mineure (octets 16…)
  const end = Math.min(buf.length, buf.readUInt32BE(0), 64);
  for (let i = 16; i + 4 <= end; i += 4) { const b = buf.toString('latin1', i, i + 4); if (b === 'heic' || b === 'heix') return true; }
  return false;
}

// Message d'erreur de l'outil (sortie d'erreur), pour le journal
const run = (cmd: string, args: string[], cwd: string) => new Promise<void>((resolve, reject) =>
  execFile(cmd, args, { timeout: 120_000, cwd, maxBuffer: 1 << 20 }, (err, _out, stderr) =>
    (err ? reject(new Error(`${cmd}: ${(String(stderr || '').trim() || err.message).slice(0, 300)}`)) : resolve())));

const exists = (f: string) => fs.access(f).then(() => true, () => false);

/** Copie du fichier où les références « auxl » (images annexes : profondeur, transparence, HDR) de la boîte iref sont rendues
 *  inconnues, donc ignorées. Certains HEIC (téléphones Samsung) citent une carte de profondeur qui n'existe pas : libheif 1.17
 *  refuse alors tout le fichier (« Non-existing depth image referenced », 2026-12-10). Même taille, image principale intacte.
 *  Renvoie null si rien n'a été changé. */
export function withoutAuxRefs(buf: Buffer): Buffer | null {
  const out = Buffer.from(buf);
  let changed = false;
  // Boîtes enfants de [start, end) : taille 32 bits (1 = taille 64 bits, 0 = jusqu'à la fin), type 4 lettres
  const each = (start: number, end: number, fn: (type: string, body: number, stop: number) => void) => {
    for (let i = start; i + 8 <= end;) {
      let size = out.readUInt32BE(i), head = 8;
      if (size === 1) { if (i + 16 > end) return; size = Number(out.readBigUInt64BE(i + 8)); head = 16; }
      if (size === 0) size = end - i;
      if (size < head || i + size > end) return;
      fn(out.toString('latin1', i + 4, i + 8), i + head, i + size);
      i += size;
    }
  };
  each(0, out.length, (type, body, stop) => {
    if (type !== 'meta') return;
    each(body + 4, stop, (t2, body2, stop2) => { // meta et iref : version et drapeaux (4 octets) avant les enfants
      if (t2 !== 'iref') return;
      for (let i = body2 + 4; i + 8 <= stop2;) {
        const size = out.readUInt32BE(i);
        if (size < 8 || i + size > stop2) break;
        if (out.toString('latin1', i + 4, i + 8) === 'auxl') { out.write('xaux', i + 4, 'latin1'); changed = true; }
        i += size;
      }
    });
  });
  return changed ? out : null;
}

// Plusieurs images dans le fichier : heif-convert numérote (photo-1.jpg…). La photo est la plus grande : une carte de profondeur
// détachée de sa photo (voir withoutAuxRefs) est petite et en niveaux de gris.
async function largestNumbered(dir: string): Promise<Buffer | null> {
  const files = (await fs.readdir(dir)).filter(f => /^photo-\d+\.jpg$/.test(f));
  if (!files.length) return null;
  const sizes = await Promise.all(files.map(async f => ({ f, size: (await fs.stat(path.join(dir, f))).size })));
  sizes.sort((a, b) => b.size - a.size);
  return fs.readFile(path.join(dir, sizes[0].f));
}

/** HEIC → JPEG (qualité 92). Lève une erreur (avec le message de l'outil) si le fichier est illisible.
 *  Dans un dossier temporaire à part : heif-convert y écrit aussi les images annexes (profondeur, HDR…), effacées avec lui.
 *  Si l'outil échoue sur une image annexe mais que la photo principale est écrite, on la garde (2026-12-10). */
export async function heicToJpeg(buf: Buffer): Promise<Buffer> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'evly-heic-'));
  const src = path.join(dir, 'photo.heic'), out = path.join(dir, 'photo.jpg');
  // Une conversion : la photo écrite (ou la plus grande s'il y en a plusieurs), sinon null et l'erreur de l'outil
  const convert = async (data: Buffer): Promise<{ jpeg: Buffer | null; error: Error | null }> => {
    for (const f of await fs.readdir(dir)) await fs.rm(path.join(dir, f), { force: true });
    await fs.writeFile(src, data, { mode: 0o600 });
    let error: Error | null = null;
    try { await run('heif-convert', ['-q', '92', src, out], dir); } catch (e) { error = e as Error; }
    const jpeg = (await exists(out)) ? await fs.readFile(out) : await largestNumbered(dir);
    return { jpeg, error };
  };
  try {
    const first = await convert(buf);
    if (first.jpeg) return first.jpeg;
    // Fichier refusé à cause d'une image annexe mal reliée (carte de profondeur) : second essai sans ces références
    const patched = withoutAuxRefs(buf);
    if (patched) {
      const second = await convert(patched);
      if (second.jpeg) return second.jpeg;
    }
    throw first.error ?? new Error('heif-convert: aucune image écrite');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

/** La photo reçue, convertie en JPEG si c'est un HEIC (sinon telle quelle). */
export const readablePhoto = async (buf: Buffer): Promise<Buffer> => (isHeif(buf) ? heicToJpeg(buf) : buf);
