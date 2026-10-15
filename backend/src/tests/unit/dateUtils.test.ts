import { computeDurationString } from '../../utils/dateUtils';

describe('computeDurationString', () => {
  test('retourne le nombre de jours entiers entre deux dates', () => {
    const start = new Date('2025-01-01T00:00:00.000Z');
    const end = new Date('2025-01-31T00:00:00.000Z');

    expect(computeDurationString(start, end)).toBe('30 jours');
  });

  test('retourne 0 jours quand les deux dates sont identiques', () => {
    const date = new Date('2025-06-15T08:30:00.000Z');

    expect(computeDurationString(date, date)).toBe('0 jours');
  });

  test('compte 366 jours sur une année bissextile complète', () => {
    const start = new Date('2024-01-01T00:00:00.000Z');
    const end = new Date('2025-01-01T00:00:00.000Z');

    expect(computeDurationString(start, end)).toBe('366 jours');
  });

  test('tronque les journées partielles vers le bas', () => {
    const start = new Date('2025-01-01T00:00:00.000Z');
    const end = new Date('2025-01-02T23:59:59.999Z');

    expect(computeDurationString(start, end)).toBe('1 jours');
  });

  test('produit une durée négative si la fin précède le début', () => {
    const start = new Date('2025-02-01T00:00:00.000Z');
    const end = new Date('2025-01-01T00:00:00.000Z');

    expect(computeDurationString(start, end)).toBe('-31 jours');
  });

  test('ignore les décalages horaires car les dates sont comparées en absolu', () => {
    const start = new Date('2025-03-29T23:00:00.000Z');
    const end = new Date('2025-03-30T23:00:00.000Z');

    expect(computeDurationString(start, end)).toBe('1 jours');
  });
});
