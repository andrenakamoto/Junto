import { describe, it, expect } from 'vitest';
import { cancelPreview } from './planCancel';

describe('Événement annulé', () => {
  it('dit pourquoi l’événement disparaît', () => {
    expect(cancelPreview('deleted', 'andre')).toBe('🚫 événement annulé par @andre');
    expect(cancelPreview('voted')).toBe('🚫 événement supprimé par le vote des participants');
    expect(cancelPreview('skipped', 'andre')).toBe('🚫 Annulé cette fois-ci : l’événement suivant est déjà prévu');
    expect(cancelPreview('circle', 'andre')).toBe('🚫 événement annulé : le Cercle a été supprimé');
  });
});
