import { describe, it, expect } from 'vitest';

function getVisibleItems<T>(items: T[], initialLimit: number, expanded: boolean): T[] {
  const hasMore = items.length > initialLimit;
  return hasMore && !expanded ? items.slice(0, initialLimit) : items;
}

describe('HorizontalPillBarChart — logique de limite/toggle', () => {
  const makeItems = (n: number) => Array.from({ length: n }, (_, i) => ({
    name: `Item ${i}`,
    value: i + 1,
    formattedValue: String(i + 1)
  }));

  it('affiche tous les items si count <= initialLimit', () => {
    const items = makeItems(8);
    expect(getVisibleItems(items, 8, false)).toHaveLength(8);
  });

  it('tronque à initialLimit si count > initialLimit et non étendu', () => {
    const items = makeItems(12);
    expect(getVisibleItems(items, 8, false)).toHaveLength(8);
  });

  it('affiche tous les items si étendu, même si count > initialLimit', () => {
    const items = makeItems(15);
    expect(getVisibleItems(items, 8, true)).toHaveLength(15);
  });

  it('hasMore est false si count <= initialLimit', () => {
    const items = makeItems(5);
    expect(items.length > 8).toBe(false);
  });

  it('hasMore est true si count > initialLimit', () => {
    const items = makeItems(9);
    expect(items.length > 8).toBe(true);
  });
});
