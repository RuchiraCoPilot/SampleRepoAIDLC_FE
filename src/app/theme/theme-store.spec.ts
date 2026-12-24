import { TestBed } from '@angular/core/testing';
import { HABIT_STORAGE } from '../habits/habit-store';
import { createMemoryStorage, MemoryStorage } from '../habits/testing/memory-storage';
import { loadTheme, saveTheme, THEME_STORAGE_KEY } from './theme-preference';
import { ThemeStore } from './theme-store';

const NOW = new Date(2026, 11, 22, 9, 0);

type Listener = (event: { matches: boolean }) => void;

/** Pretends the device prefers dark (or light); `change` fires the device's change event. */
function stubDevice(dark: boolean): { change: (nextDark: boolean) => void } {
  const listeners: Listener[] = [];
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: () => ({
      matches: dark,
      addEventListener: (_type: string, listener: Listener) => listeners.push(listener),
    }),
  });
  return { change: (nextDark) => listeners.forEach((listener) => listener({ matches: nextDark })) };
}

function createStore(storage: MemoryStorage = createMemoryStorage()): ThemeStore {
  TestBed.configureTestingModule({ providers: [{ provide: HABIT_STORAGE, useValue: storage }] });
  return TestBed.inject(ThemeStore);
}

describe('ThemeStore', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(window, 'matchMedia');
    document.documentElement.removeAttribute('data-theme');
  });

  it('follows a dark device when nothing is saved, and sets no data-theme', () => {
    stubDevice(true);
    expect(createStore().theme()).toBe('dark');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('is light when nothing is saved and the browser has no matchMedia', () => {
    expect(createStore().theme()).toBe('light');
  });

  it('uses a saved light choice on a dark device, applies it and refreshes savedAt', () => {
    stubDevice(true);
    const storage = createMemoryStorage();
    saveTheme(storage, 'light', new Date(2026, 0, 1));
    expect(createStore(storage).theme()).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(JSON.parse(storage.getItem(THEME_STORAGE_KEY) ?? '').savedAt).toBe(NOW.toISOString());
  });

  it('flips on toggle, sets data-theme and saves the choice', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage);
    store.toggle();
    expect(store.theme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(loadTheme(storage, NOW)).toBe('dark');
    store.toggle();
    expect(store.theme()).toBe('light');
    expect(loadTheme(storage, NOW)).toBe('light');
  });

  it('still flips when saving fails', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage);
    storage.shouldFailWrites = true;
    store.toggle();
    expect(store.theme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('follows a device change until a choice is made, then ignores it', () => {
    const device = stubDevice(false);
    const store = createStore();
    expect(store.theme()).toBe('light');
    device.change(true);
    expect(store.theme()).toBe('dark');
    store.toggle();
    expect(store.theme()).toBe('light');
    device.change(true);
    expect(store.theme()).toBe('light');
  });

  it('ignores an unreadable saved choice and follows the device', () => {
    stubDevice(true);
    const storage = createMemoryStorage();
    storage.shouldFailReads = true;
    expect(createStore(storage).theme()).toBe('dark');
  });
});
