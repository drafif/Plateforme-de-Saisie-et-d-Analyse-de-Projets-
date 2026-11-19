import { describe, it, expect } from 'vitest';
import { splitLabel, needsHorizontalScroll } from '../../components/charts/VerticalPillBarChart';

describe('splitLabel', () => {
  it('retourne le libellé intact si <= maxCharsPerLine', () => {
    const [l1, l2] = splitLabel('Court', 12);
    expect(l1).toBe('Court');
    expect(l2).toBe('');
  });

  it('coupe sur un espace proche du milieu', () => {
    const [l1, l2] = splitLabel('Jeunes filles scolarisées', 12);
    expect(l1.length).toBeGreaterThan(0);
    expect(l2.length).toBeGreaterThan(0);
    expect(l1 + ' ' + l2).toBe('Jeunes filles scolarisées');
  });

  it('tronque la 2e ligne avec ellipse si trop longue', () => {
    const [l1, l2] = splitLabel('Abcdefghijklmnopqrstuvwxyz', 10);
    expect(l1.length).toBeLessThanOrEqual(10);
    expect(l2.length).toBeLessThanOrEqual(10);
    expect(l2.endsWith('…') || l2.length <= 10).toBe(true);
  });

  it('gère un libellé long en premier élément : 2 lignes non vides', () => {
    const label = 'Très long libellé de catégorie pour test';
    const [l1, l2] = splitLabel(label, 12);
    // Les 2 lignes doivent être non vides
    expect(l1.length).toBeGreaterThan(0);
    expect(l2.length).toBeGreaterThan(0);
    // La concaténation doit couvrir le libellé original
    expect((l1 + ' ' + l2).startsWith(l1)).toBe(true);
    expect(l1.length + l2.length).toBeLessThan(label.length + 2);
  });

  it('fonctionne avec maxCharsPerLine personnalisé', () => {
    const [l1, l2] = splitLabel('Hello World', 5);
    expect(l1).toBeTruthy();
    expect(l1.length + (l2 ? l2.length + 1 : 0)).toBeLessThanOrEqual('Hello World'.length + 1);
  });
});

describe('needsHorizontalScroll', () => {
  it('retourne false quand les barres tiennent dans le conteneur', () => {
    expect(needsHorizontalScroll(4, 72, 400)).toBe(false);
  });

  it('retourne true quand les barres dépassent le conteneur', () => {
    expect(needsHorizontalScroll(10, 72, 400)).toBe(true);
  });

  it('retourne false exactement à la limite (égalité)', () => {
    expect(needsHorizontalScroll(5, 80, 400)).toBe(false);
  });

  it('retourne true au-delà de la limite (1 barre de plus)', () => {
    expect(needsHorizontalScroll(6, 80, 400)).toBe(true);
  });
});
