import '@testing-library/jest-dom';

// Ensure localStorage is available in jsdom test environment.
// Some app code uses `window.localStorage` directly, so we polyfill both.
const store = new Map<string, string>();
const storagePolyfill: Storage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => { store.set(key, value); },
  removeItem: (key: string) => { store.delete(key); },
  clear: () => { store.clear(); },
  get length() { return store.size; },
  key: (index: number) => Array.from(store.keys())[index] ?? null,
};

Object.defineProperty(globalThis, 'localStorage', {
  value: storagePolyfill,
  writable: true,
  configurable: true,
});

// Also expose on window (some code accesses window.localStorage)
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'localStorage', {
    value: storagePolyfill,
    writable: true,
    configurable: true,
  });
}