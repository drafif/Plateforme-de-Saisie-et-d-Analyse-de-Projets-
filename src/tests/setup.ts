/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Node 25 expose un `localStorage` natif expérimental qui masque celui de jsdom
 * et reste inutilisable sans l'option `--localstorage-file`. On installe donc un
 * Storage en mémoire, suffisant et déterministe pour les tests unitaires.
 */
class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? (this.store.get(key) as string) : null;
  }

  key(index: number): string | null {
    return [...this.store.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

for (const name of ['localStorage', 'sessionStorage'] as const) {
  Object.defineProperty(globalThis, name, {
    value: new MemoryStorage(),
    configurable: true,
    writable: true,
  });
}
