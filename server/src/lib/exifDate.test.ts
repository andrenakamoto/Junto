import { describe, it, expect } from 'vitest';
import { findExifDate, readExifDate, takenAtFrom } from './exifDate';

// Petit bloc TIFF : IFD0 avec un pointeur vers l'IFD Exif, qui contient DateTimeOriginal (+ décalage facultatif)
function tiff(le: boolean, date: string, offset?: string): Buffer {
  const entries: [number, string][] = [[0x9003, date], ...(offset ? [[0x9011, offset] as [number, string]] : [])];
  const b = Buffer.alloc(256);
  const w16 = (o: number, x: number) => (le ? b.writeUInt16LE(x, o) : b.writeUInt16BE(x, o));
  const w32 = (o: number, x: number) => (le ? b.writeUInt32LE(x, o) : b.writeUInt32BE(x, o));
  b.write(le ? 'II' : 'MM', 0, 'latin1'); w16(2, 42); w32(4, 8);
  w16(8, 1); w16(10, 0x8769); w16(12, 4); w32(14, 1); w32(18, 26); // IFD0 : pointeur Exif → 26
  w16(26, entries.length);
  let data = 26 + 2 + entries.length * 12 + 4;
  entries.forEach(([tag, s], i) => {
    const e = 28 + i * 12; w16(e, tag); w16(e + 2, 2); w32(e + 4, s.length + 1); w32(e + 8, data);
    b.write(s, data, 'latin1'); data += s.length + 1;
  });
  return Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), b]);
}

describe('readExifDate', () => {
  it('lit la date de prise de vue (petit et grand boutiste) et le décalage', () => {
    expect(readExifDate(tiff(true, '2026:12:06 21:34:10'))).toEqual({ date: '2026:12:06 21:34:10' });
    expect(readExifDate(tiff(false, '2026:12:06 21:34:10', '+01:00'))).toEqual({ date: '2026:12:06 21:34:10', offset: '+01:00' });
  });
  it('ignore un bloc quelconque', () => {
    expect(readExifDate(Buffer.from('pas des métadonnées'))).toBeNull();
    expect(readExifDate(Buffer.alloc(0))).toBeNull();
  });
});

describe('takenAtFrom', () => {
  it('applique le décalage de la photo, sinon l’heure suisse', () => {
    expect(takenAtFrom({ date: '2026:12:06 21:34:10', offset: '+01:00' })!.toISOString()).toBe('2026-12-06T20:34:10.000Z');
    expect(takenAtFrom({ date: '2026:07:01 12:00:00' })!.toISOString()).toBe('2026-07-01T10:00:00.000Z');
  });
  it('refuse une date absente, mal formée ou invraisemblable', () => {
    const now = new Date('2026-12-10T12:00:00Z');
    expect(takenAtFrom(null)).toBeNull();
    expect(takenAtFrom({ date: 'hier soir' })).toBeNull();
    expect(takenAtFrom({ date: '0000:00:00 00:00:00' })).toBeNull();
    expect(takenAtFrom({ date: '2030:01:01 00:00:00' }, now)).toBeNull();
    expect(takenAtFrom({ date: { not: 1 } })).toBeNull();
  });
});

describe('findExifDate', () => {
  it('trouve le bloc EXIF au milieu d’un fichier (HEIC), en sautant un faux « Exif »', () => {
    const file = Buffer.concat([Buffer.from('ftypheic....infeExif\0\0mime', 'latin1'), Buffer.alloc(40), tiff(true, '2026:12:06 21:34:10'), Buffer.alloc(100)]);
    expect(findExifDate(file)).toEqual({ date: '2026:12:06 21:34:10' });
    expect(findExifDate(Buffer.from('ftypheic....infeExif\0\0mime', 'latin1'))).toBeNull();
  });
});
