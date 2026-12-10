// Photos HEIC / HEIF (2026-12-10) : sharp (binaires précompilés) ne lit pas le HEIC des téléphones (codec HEVC), et Chrome sur Android
// ne sait pas le réduire avant l'envoi. Le serveur le convertit donc en JPEG avec heif-convert (paquet libheif-examples, décodeur
// libde265), puis la photo suit le chemin habituel (sharp : redressée, réduite, sans métadonnées).
import { execFile } from 'child_process';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';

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

const run = (cmd: string, args: string[]) => new Promise<void>((resolve, reject) =>
  execFile(cmd, args, { timeout: 60_000 }, err => (err ? reject(err) : resolve())));

/** HEIC → JPEG (qualité 92). Lève une erreur si l'outil manque ou si le fichier est illisible. */
export async function heicToJpeg(buf: Buffer): Promise<Buffer> {
  const base = path.join(os.tmpdir(), `evly-heic-${crypto.randomUUID()}`);
  const src = base + '.heic', out = base + '.jpg';
  try {
    await fs.writeFile(src, buf, { mode: 0o600 });
    // heif-convert (libheif ≤ 1.17, Ubuntu 24.04), heif-dec (libheif plus récent)
    try { await run('heif-convert', ['-q', '92', src, out]); } catch { await run('heif-dec', ['-q', '92', src, out]); }
    return await fs.readFile(out);
  } finally {
    await Promise.all([fs.rm(src, { force: true }), fs.rm(out, { force: true })]);
  }
}

/** La photo reçue, convertie en JPEG si c'est un HEIC (sinon telle quelle). */
export const readablePhoto = async (buf: Buffer): Promise<Buffer> => (isHeif(buf) ? heicToJpeg(buf) : buf);
