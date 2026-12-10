// Date de prise de vue d'une photo (album souvenir, tri « Prise de vue », 2026-12-10). On ne lit QUE la date dans les métadonnées
// EXIF : tout le reste (position GPS comprise) est effacé par sharp comme avant. Miroir du lecteur côté client : client/src/lib/exifDate.ts
// (le téléphone lit la date avant de réduire la photo, ce qui efface les métadonnées).
import { fromZurich } from './recurrence';

export type RawExifDate = { date: string; offset?: string };

/** Date brute (« 2026:12:06 21:34:10 ») et décalage horaire (« +01:00 ») d'un bloc EXIF / TIFF, avec ou sans l'en-tête « Exif\0\0 ». */
export function readExifDate(input: Uint8Array): RawExifDate | null {
  let start = 0;
  if (input.length >= 6 && String.fromCharCode(...input.subarray(0, 4)) === 'Exif') start = 6;
  const v = new DataView(input.buffer, input.byteOffset + start, input.byteLength - start);
  if (v.byteLength < 8) return null;
  const order = v.getUint16(0);
  const le = order === 0x4949; if (!le && order !== 0x4d4d) return null;
  const u16 = (o: number) => v.getUint16(o, le), u32 = (o: number) => v.getUint32(o, le);
  if (u16(2) !== 42) return null;
  // Entrées d'un répertoire : tag → [type, nombre, valeur ou adresse]
  const ifd = (off: number): Map<number, { count: number; at: number }> => {
    const out = new Map<number, { count: number; at: number }>();
    if (off < 8 || off + 2 > v.byteLength) return out;
    const n = u16(off);
    for (let i = 0; i < n && off + 2 + i * 12 + 12 <= v.byteLength; i++) {
      const e = off + 2 + i * 12, count = u32(e + 4);
      out.set(u16(e), { count, at: count <= 4 ? e + 8 : u32(e + 8) });
    }
    return out;
  };
  const text = (entry?: { count: number; at: number }) => {
    if (!entry || entry.count > 64 || entry.at + entry.count > v.byteLength) return undefined;
    let s = '';
    for (let i = 0; i < entry.count; i++) { const c = v.getUint8(entry.at + i); if (!c) break; s += String.fromCharCode(c); }
    return s.trim() || undefined;
  };
  const ifd0 = ifd(u32(4));
  const exifPtr = ifd0.get(0x8769);
  const exif = exifPtr ? ifd(u32(exifPtr.at)) : new Map();
  // Prise de vue, sinon numérisation, sinon date du fichier
  const date = text(exif.get(0x9003)) ?? text(exif.get(0x9004)) ?? text(ifd0.get(0x0132));
  if (!date) return null;
  const offset = text(exif.get(0x9011)) ?? text(exif.get(0x9010));
  return offset ? { date, offset } : { date };
}

/** Date d'une photo d'après son fichier d'origine, quel que soit le format (HEIC compris : heif-convert ne garde pas la date) :
 *  premier bloc « Exif\0\0 » suivi d'un vrai en-tête TIFF, cherché dans les 512 premiers Ko puis les 512 derniers. */
export function findExifDate(buf: Buffer): RawExifDate | null {
  const starts = [0, ...(buf.length > 1024 * 1024 ? [buf.length - 512 * 1024] : [])];
  for (const start of starts) {
    const end = Math.min(buf.length, start + 512 * 1024);
    for (let i = buf.indexOf('Exif\0\0', start, 'latin1'); i >= 0 && i < end; i = buf.indexOf('Exif\0\0', i + 1, 'latin1')) {
      const h = buf.toString('latin1', i + 6, i + 10);
      if (h !== 'II*\0' && h !== 'MM\0*') continue;
      const found = readExifDate(buf.subarray(i));
      if (found) return found;
    }
  }
  return null;
}

/** Instant de la prise de vue : décalage indiqué par la photo, sinon heure suisse. null si la date est absente ou invraisemblable. */
export function takenAtFrom(raw: { date?: unknown; offset?: unknown } | null | undefined, now = new Date()): Date | null {
  if (!raw || typeof raw.date !== 'string') return null;
  const m = /^(\d{4})[:-](\d{2})[:-](\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(raw.date.trim());
  if (!m) return null;
  const [y, mo, d, h, mi, s] = m.slice(1).map(Number);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return null;
  const off = typeof raw.offset === 'string' ? /^([+-])(\d{2}):(\d{2})$/.exec(raw.offset.trim()) : null;
  const at = off
    ? new Date(Date.UTC(y, mo - 1, d, h, mi, s) - (off[1] === '-' ? -1 : 1) * (Number(off[2]) * 60 + Number(off[3])) * 60_000)
    : fromZurich(y, mo, d, h, mi, s);
  if (isNaN(at.getTime()) || y < 2000 || at.getTime() > now.getTime() + 86_400_000) return null;
  return at;
}
