import { describe, it, expect } from 'vitest';
import { isHeif, withoutAuxRefs } from './heic';

const ftyp = (major: string, compat: string[] = []) => {
  const b = Buffer.alloc(16 + compat.length * 4);
  b.writeUInt32BE(b.length, 0); b.write('ftyp', 4, 'latin1'); b.write(major, 8, 'latin1');
  compat.forEach((c, i) => b.write(c, 16 + i * 4, 'latin1'));
  return Buffer.concat([b, Buffer.alloc(32)]);
};

describe('isHeif', () => {
  it('reconnaît les HEIC des téléphones', () => {
    expect(isHeif(ftyp('heic', ['mif1', 'heic']))).toBe(true);
    expect(isHeif(ftyp('mif1', ['heic']))).toBe(true);
    expect(isHeif(ftyp('heix'))).toBe(true);
  });
  it('laisse l’AVIF, le JPEG et le PNG à sharp', () => {
    expect(isHeif(ftyp('avif', ['mif1']))).toBe(false);
    expect(isHeif(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe(false);
    expect(isHeif(Buffer.from('\x89PNG\r\n\x1a\n0000', 'latin1'))).toBe(false);
    expect(isHeif(Buffer.alloc(4))).toBe(false);
  });
});

describe('withoutAuxRefs', () => {
  const box = (type: string, body: Buffer) => { const h = Buffer.alloc(8); h.writeUInt32BE(8 + body.length); h.write(type, 4, 'latin1'); return Buffer.concat([h, body]); };
  const full = (type: string, children: Buffer[]) => box(type, Buffer.concat([Buffer.alloc(4), ...children]));
  const ref = (type: string) => box(type, Buffer.from('000900010001', 'hex'));
  it('rend inconnues les références auxl de iref, sans changer la taille', () => {
    const file = Buffer.concat([box('ftyp', Buffer.from('heic')), full('meta', [box('pitm', Buffer.alloc(6)), full('iref', [ref('dimg'), ref('auxl'), ref('cdsc')])]), box('mdat', Buffer.from('auxl'))]);
    const out = withoutAuxRefs(file)!;
    expect(out.length).toBe(file.length);
    expect(out.toString('latin1')).toContain('xaux');
    expect(out.toString('latin1')).toContain('dimg');
    expect(out.toString('latin1')).toContain('cdsc');
    expect(out.toString('latin1').endsWith('auxl')).toBe(true); // hors de iref : intact
  });
  it('renvoie null sans référence annexe ou pour un fichier quelconque', () => {
    expect(withoutAuxRefs(Buffer.concat([box('ftyp', Buffer.from('heic')), full('meta', [full('iref', [ref('dimg')])])]))).toBeNull();
    expect(withoutAuxRefs(Buffer.from('pas une image'))).toBeNull();
  });
});
