import { describe, expect, it } from 'vitest';
import { delayChanges, indexForStart, moveItem, parseProgramInput, reminderDueFor, scheduleItems, hourReminderDue, hourReminderText, slotText } from './program';

const at = (hhmm: string) => new Date(`2026-12-04T${hhmm}:00Z`);
const item = (id: string, durationMin: number, fixedStart: Date | null = null) => ({ id, durationMin, fixedStart });

describe('scheduleItems', () => {
  it('enchaîne les moments depuis le début de l’événement', () => {
    const s = scheduleItems([item('accueil', 30), item('discours', 15), item('apero', 45)], at('18:00'));
    expect(s.map(x => x.start?.toISOString().slice(11, 16))).toEqual(['18:00', '18:30', '18:45']);
    expect(s[2].end?.toISOString().slice(11, 16)).toBe('19:30');
  });
  it('une heure fixe repart de là, la suite s’enchaîne après elle', () => {
    const s = scheduleItems([item('accueil', 30), item('repas', 90, at('20:00')), item('quiz', 30)], at('18:00'));
    expect(s.map(x => x.start?.toISOString().slice(11, 16))).toEqual(['18:00', '20:00', '21:30']);
  });
  it('un moment en parallèle ne décale pas la suite', () => {
    const cocktails = { ...item('cocktails', 15, at('18:00')), parallel: true };
    const s = scheduleItems([item('salle', 30), cocktails, item('arrivee', 30)], at('18:00'));
    expect(s.map(x => x.start?.toISOString().slice(11, 16))).toEqual(['18:00', '18:00', '18:30']);
  });
  it('un moment à heure précise se range d’après son heure', () => {
    const s = scheduleItems([item('salle', 30), item('arrivee', 30), item('apero', 60)], at('18:00'));
    expect(indexForStart(s, at('18:15'))).toBe(1);
    expect(indexForStart(s, at('18:30'))).toBe(2);
    expect(indexForStart(s, at('22:00'))).toBe(3);
  });
  it('« +15 min » allonge le dernier moment en séquence, pas un moment en parallèle', () => {
    const items = [item('salle', 30), { ...item('cocktails', 15, at('18:00')), parallel: true }, item('arrivee', 30)];
    expect(delayChanges(items, 'arrivee', 15, 'shift', at('18:00'))).toEqual([{ id: 'salle', durationMin: 45 }]);
  });
  it('en parallèle seulement avec une heure', () => {
    expect(parseProgramInput({ title: 'X', parallel: true })).toMatchObject({ parallel: false });
    expect(parseProgramInput({ title: 'X', parallel: true, fixedStart: '2026-12-04T18:00:00Z' })).toMatchObject({ parallel: true });
  });
  it('sans début d’événement ni heure fixe : pas d’heure', () => {
    expect(scheduleItems([item('a', 10)], null)[0].start).toBeNull();
  });
});

describe('delayChanges', () => {
  const items = [item('accueil', 30), item('discours', 15), item('repas', 90, at('20:00'))];
  it('« +15 min » sur le moment en cours le prolonge', () => {
    expect(delayChanges(items, 'discours', 15, 'extend', at('18:00'))).toEqual([{ id: 'discours', durationMin: 30 }]);
  });
  it('décaler un moment allonge le précédent, ou avance son heure fixe', () => {
    expect(delayChanges(items, 'discours', 15, 'shift', at('18:00'))).toEqual([{ id: 'accueil', durationMin: 45 }]);
    expect(delayChanges(items, 'repas', 15, 'shift', at('18:00'))).toEqual([{ id: 'repas', fixedStart: at('20:15') }]);
    expect(delayChanges(items, 'accueil', 15, 'shift', at('18:00'))).toEqual([{ id: 'accueil', fixedStart: at('18:15') }]);
    expect(delayChanges(items, 'accueil', 15, 'shift', null)).toBeNull();
  });
});

describe('moveItem / rappels / saisie', () => {
  it('déplace d’un cran, pas au-delà des bords', () => {
    expect(moveItem(['a', 'b', 'c'], 'b', 'up')).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 'c', 'down')).toEqual(['a', 'b', 'c']);
  });
  it('rappel dans les 10 minutes, une fois par heure de début', () => {
    const now = at('18:52').getTime();
    expect(reminderDueFor({ start: at('19:00'), end: null, remindedStart: null }, now)).toBe(true);
    expect(reminderDueFor({ start: at('19:00'), end: null, remindedStart: at('19:00') }, now)).toBe(false);
    expect(reminderDueFor({ start: at('19:00'), end: null, remindedStart: at('18:45') }, now)).toBe(true);
    expect(reminderDueFor({ start: at('19:15'), end: null, remindedStart: null }, now)).toBe(false);
    expect(reminderDueFor({ start: at('18:50'), end: null, remindedStart: null }, now)).toBe(false);
  });
  it('valide un moment', () => {
    expect(parseProgramInput({ title: ' Discours ', durationMin: 15, assigneeIds: ['a', 'a'] }))
      .toMatchObject({ title: 'Discours', durationMin: 15, fixedStart: null, assigneeIds: ['a'] });
    expect(parseProgramInput({ title: 'X', durationMin: -5 })).toHaveProperty('error');
    expect(parseProgramInput({ title: 'X', fixedStart: { gt: '' } })).toHaveProperty('error');
    expect(parseProgramInput({ title: '' })).toHaveProperty('error');
  });
});

describe('rappel d’une heure (2026-12-03)', () => {
  const now = new Date('2026-12-05T17:00:00Z').getTime();
  const at = (min: number) => new Date(now + min * 60000);
  it('dans l’heure, mais pas dans les 10 dernières minutes', () => {
    expect(hourReminderDue(at(45), null, now)).toBe(true);
    expect(hourReminderDue(at(60), null, now)).toBe(true);
    expect(hourReminderDue(at(61), null, now)).toBe(false);
    expect(hourReminderDue(at(8), null, now)).toBe(false);
    expect(hourReminderDue(at(-5), null, now)).toBe(false);
  });
  it('une seule fois par heure de début, à nouveau si le moment bouge', () => {
    expect(hourReminderDue(at(45), at(45), now)).toBe(false);
    expect(hourReminderDue(at(50), at(45), now)).toBe(true);
  });
  it('texte : un moment, ou la liste', () => {
    expect(hourReminderText([{ title: 'Accueil', start: at(45) }], now)).toBe('⏰ Ton moment « Accueil » commence à 18h45, dans 45 minutes');
    expect(hourReminderText([{ title: 'Accueil', start: at(45) }, { title: 'Repas', start: at(120) }], now)).toBe('⏰ Tes prochains moments : 18h45 Accueil · 20h00 Repas');
  });
  it('horaire', () => {
    expect(slotText(at(0), at(30))).toBe('18h00 – 18h30');
    expect(slotText(at(0), at(0))).toBe('18h00');
    expect(slotText(null, null)).toBe(null);
  });
});
