// Date de prise de vue d'une photo, lue avant que le téléphone ne la réduise (ce qui efface les métadonnées) et envoyée avec elle
// (album souvenir, tri « Prise de vue », 2026-12-10). Seule la date est lue ; le serveur la vérifie (lib/exifDate.ts, même lecteur).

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

/** Date brute d'une photo JPEG (segment APP1 « Exif »). null pour un autre format (HEIC : lue par le serveur) ou sans date. */
export async function photoExifDate(file: Blob): Promise<RawExifDate | null> {
  try {
    const head = new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer());
    if (head[0] !== 0xff || head[1] !== 0xd8) return null;
    for (let i = 2; i + 4 <= head.length;) {
      if (head[i] !== 0xff) return null;
      const marker = head[i + 1], len = (head[i + 2] << 8) | head[i + 3];
      if (marker === 0xda || marker === 0xd9) return null; // début de l'image : plus de métadonnées
      if (marker === 0xe1 && head[i + 4] === 0x45 && head[i + 5] === 0x78) return readExifDate(head.subarray(i + 4, Math.min(head.length, i + 2 + len)));
      i += 2 + len;
    }
  } catch { /* pas de date */ }
  return null;
}
