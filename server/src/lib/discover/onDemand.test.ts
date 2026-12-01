import { describe, expect, it, vi } from 'vitest';
vi.mock('../prisma', () => ({ default: {} }));
vi.mock('./sync', () => ({ syncSource: vi.fn() }));
import { departmentsFor } from './onDemand';

describe('idées de sorties à la demande (départements concernés)', () => {
  it('autour de Paris : Paris et la petite couronne', () => {
    const d = departmentsFor({ point: { lat: 48.86, lon: 2.35, radius: 10 } });
    expect(d).toEqual(expect.arrayContaining(['75', '92', '93', '94']));
  });
  it('une région : tous ses départements ; un canton suisse : aucun', () => {
    expect(departmentsFor({ canton: 'R53' })).toEqual(['22', '29', '35', '56']);
    expect(departmentsFor({ canton: '29' })).toEqual(['29']);
    expect(departmentsFor({ canton: 'VD' })).toEqual([]);
  });
  it('au cœur de la Suisse : aucun département français', () => {
    expect(departmentsFor({ point: { lat: 46.95, lon: 7.45, radius: 25 } })).toEqual([]);
  });
});
