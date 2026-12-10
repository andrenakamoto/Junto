import { describe, it, expect } from 'vitest';
import { isHeif } from './heic';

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
