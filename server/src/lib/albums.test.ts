import { describe, expect, it } from 'vitest';
import { expiresFor, isAlbumToken, newAlbumToken, parseAuthorName, parseDeviceId, albumFile, seesAlbumInList, standaloneEventEnd, parseOwnerEmail, albumMaxPhotos } from './albums';

describe('album souvenir', () => {
  it('garde l’album 7 jours après la fin de la soirée', () => {
    expect(expiresFor(new Date('2026-12-05T02:00:00Z')).toISOString()).toBe('2026-12-12T02:00:00.000Z');
  });
  it('fabrique un lien impossible à deviner, et le reconnaît', () => {
    const t = newAlbumToken();
    expect(t).toHaveLength(24);
    expect(isAlbumToken(t)).toBe(true);
    expect(newAlbumToken()).not.toBe(t);
    expect(isAlbumToken('../etc/passwd')).toBe(false);
    expect(isAlbumToken({ not: '' })).toBe(false);
  });
  it('vérifie le prénom et l’appareil', () => {
    expect(parseAuthorName('  Léa   M. ')).toBe('Léa M.');
    expect(parseAuthorName('')).toBeNull();
    expect(parseAuthorName('x'.repeat(31))).toBeNull();
    expect(parseAuthorName(42)).toBeNull();
    expect(parseDeviceId('abcDEF123_-abcdef0')).toBe('abcDEF123_-abcdef0');
    expect(parseDeviceId('court')).toBeNull();
    expect(parseDeviceId('a b c d e f g h i j k')).toBeNull();
  });
  it('refuse une clé de fichier qui sortirait du dossier', () => {
    expect(() => albumFile('abc', '../../x')).toThrow();
    expect(albumFile('abc', '11111111-2222-3333-4444-555555555555', true)).toMatch(/albums\/abc\/11111111-2222-3333-4444-555555555555-s\.jpg$/);
  });
});

describe('albums dans le Cercle (seesAlbumInList)', () => {
  const now = new Date('2026-12-05T12:00:00Z');
  const a = { audienceIds: ['in1'], createdById: 'org', expiresAt: new Date('2026-12-08T12:00:00Z') };
  it('participants, la personne qui l’a ouvert et celles qui ont mis une photo', () => {
    expect(seesAlbumInList(a, 'in1', {}, now)).toBe(true);
    expect(seesAlbumInList(a, 'org', {}, now)).toBe(true);
    expect(seesAlbumInList(a, 'x', { posted: true }, now)).toBe(true);
    expect(seesAlbumInList(a, 'x', { memberOfPlan: true }, now)).toBe(true);
  });
  it('pas les autres membres du Cercle, ni après l’effacement', () => {
    expect(seesAlbumInList(a, 'x', {}, now)).toBe(false);
    expect(seesAlbumInList(a, 'in1', {}, new Date('2026-12-09T00:00:00Z'))).toBe(false);
  });
});

describe('album sans événement (/nouvel-album)', () => {
  const now = new Date('2026-12-07T12:00:00Z');
  it('fin de la soirée : le lendemain vers 6 h', () => {
    expect(standaloneEventEnd('2026-12-12', now)?.toISOString()).toBe('2026-12-13T05:00:00.000Z');
  });
  it('refuse une date invalide, trop ancienne ou trop lointaine', () => {
    expect(standaloneEventEnd('2026-02-31', now)).toBeNull();
    expect(standaloneEventEnd('12.12.2026', now)).toBeNull();
    expect(standaloneEventEnd('2026-11-20', now)).toBeNull();
    expect(standaloneEventEnd('2028-01-01', now)).toBeNull();
    expect(standaloneEventEnd({ not: '' }, now)).toBeNull();
    expect(standaloneEventEnd('2026-12-03', now)).not.toBeNull();
  });
  it('sans compte : 3 jours et 100 photos ; avec compte : 7 jours et 600', () => {
    const end = new Date('2026-12-13T05:00:00Z');
    expect(expiresFor(end, true).toISOString()).toBe('2026-12-16T05:00:00.000Z');
    expect(expiresFor(end).toISOString()).toBe('2026-12-20T05:00:00.000Z');
    expect(albumMaxPhotos(true)).toBe(100);
    expect(albumMaxPhotos(false)).toBe(600);
  });
  it('email facultatif', () => {
    expect(parseOwnerEmail('')).toBeNull();
    expect(parseOwnerEmail(undefined)).toBeNull();
    expect(parseOwnerEmail(' Julie@Exemple.CH ')).toBe('julie@exemple.ch');
    expect(parseOwnerEmail('julie')).toBeUndefined();
    expect(parseOwnerEmail({ a: 1 })).toBeUndefined();
  });
});

describe('nom des photos téléchargées', () => {
  it('nom de l’événement, prénom et numéro', async () => {
    const { albumPhotoName, attachmentHeader } = await import('./albums');
    expect(albumPhotoName('Mariage de Léa et Tom', 'Julie', 3)).toBe('Mariage de Léa et Tom - Julie - 003.jpg');
    expect(albumPhotoName('Soirée 20/12 : "fun"', '  ', 12)).toBe('Soirée 20 12 fun - Photo - 012.jpg');
    expect(albumPhotoName('🎉 Anniv de Zoé 🥂🎂', 'Léa 😍', 1)).toBe('Anniv de Zoé - Léa - 001.jpg');
    expect(albumPhotoName('🎉🎉', '👍', 7)).toBe('Album - Photo - 007.jpg');
    expect(albumPhotoName('Noël en famille…', 'Tom', 2)).toBe('Noël en famille - Tom - 002.jpg');
    expect(albumPhotoName('Fête ★ d’été ♥', 'Chloé', 4)).toBe("Fête d'été - Chloé - 004.jpg");
    const { albumZipName } = await import('./albums');
    expect(albumZipName('🎄 Noël 2026 🎁')).toBe('Noël 2026 - album.zip');
    expect(attachmentHeader('Léa - 001.jpg')).toBe(`attachment; filename="Lea - 001.jpg"; filename*=UTF-8''L%C3%A9a%20-%20001.jpg`);
  });
});
