// Covoiturage à plusieurs (2026-12-01) : une personne prend ou cherche plusieurs places (famille, enfants…).
// RidePassenger.seats / RideRequest.seats = nombre de places, la personne comprise (1 par défaut : anciennes apps).

export const MAX_SEATS = 8;

// Places déjà prises dans une voiture (sans `seats` : 1, comme avant)
export function takenSeats(passengers: { seats?: number | null; userId?: string }[], exceptUserId?: string): number {
  return passengers.reduce((n, p) => (exceptUserId && p.userId === exceptUserId ? n : n + Math.max(1, p.seats ?? 1)), 0);
}

// Nombre de places demandé : absent = `fallback` ; sinon entier de 1 à MAX_SEATS, ou null si invalide
export function parseSeatCount(value: unknown, fallback = 1): number | null {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= MAX_SEATS ? n : null;
}
