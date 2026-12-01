import { describe, expect, it } from 'vitest';
import { parseSeatCount, takenSeats } from './rideSeats';

describe('takenSeats', () => {
  it('additionne les places, 1 sans valeur', () => expect(takenSeats([{ seats: 3 }, {}, { seats: null }])).toBe(5));
  it('sans la personne qui change son nombre', () =>
    expect(takenSeats([{ userId: 'a', seats: 3 }, { userId: 'b', seats: 2 }], 'a')).toBe(2));
});

describe('parseSeatCount', () => {
  it('absent = valeur par défaut', () => expect(parseSeatCount(undefined, 1)).toBe(1));
  it('nombre valable', () => expect(parseSeatCount('3')).toBe(3));
  it('refuse 0, 9 et les décimales', () => {
    expect(parseSeatCount(0)).toBeNull();
    expect(parseSeatCount(9)).toBeNull();
    expect(parseSeatCount(1.5)).toBeNull();
    expect(parseSeatCount({ a: 1 })).toBeNull();
  });
});
