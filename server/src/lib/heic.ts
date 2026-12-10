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

/** HEIC → JPEG (qualité 92). Lève une erreur (avec le message de l'outil) si le fichier est illisible.
 *  Dans un dossier temporaire à part : heif-convert y écrit aussi les images annexes (profondeur, HDR…), effacées avec lui.
 *  Si l'outil échoue sur une image annexe mais que la photo principale est écrite, on la garde (2026-12-10). */
export async function heicToJpeg(buf: Buffer): Promise<Buffer> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'evly-heic-'));
  const src = path.join(dir, 'photo.heic'), out = path.join(dir, 'photo.jpg');
  try {
    await fs.writeFile(src, buf, { mode: 0o600 });
    let failure: Error | null = null;
    try { await run('heif-convert', ['-q', '92', src, out], dir); } catch (e) { failure = e as Error; }
    if (await exists(out)) return await fs.readFile(out);
    // Plusieurs images dans le fichier : heif-convert numérote (photo-1.jpg…), la première est la photo principale
    const numbered = (await fs.readdir(dir)).filter(f => /^photo-\d+\.jpg$/.test(f)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)));
    if (numbered.length) return await fs.readFile(path.join(dir, numbered[0]));
    throw failure ?? new Error('heif-convert: aucune image écrite');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

/** La photo reçue, convertie en JPEG si c'est un HEIC (sinon telle quelle). */
export const readablePhoto = async (buf: Buffer): Promise<Buffer> => (isHeif(buf) ? heicToJpeg(buf) : buf);
