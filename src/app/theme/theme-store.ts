import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import { HABIT_STORAGE } from '../habits/habit-store';
import { loadTheme, nextTheme, saveTheme, Theme } from './theme-preference';

/** The browser's "prefers dark" query, or null where matchMedia doesn't exist (e.g. jsdom). */
function deviceQuery(): MediaQueryList | null {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
}

/** Holds the light/dark theme: the remembered choice, else the device's setting. */
@Injectable({ providedIn: 'root' })
export class ThemeStore {
  private readonly storage = inject(HABIT_STORAGE);
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly query = deviceQuery();
  private readonly chosen = signal<Theme | null>(loadTheme(this.storage, new Date()));
  private readonly deviceDark = signal(this.query?.matches ?? false);

  readonly theme = computed<Theme>(() => this.chosen() ?? (this.deviceDark() ? 'dark' : 'light'));

  constructor() {
    this.query?.addEventListener('change', (event) => this.deviceDark.set(event.matches));
    const saved = this.chosen();
    if (saved !== null) {
      this.root.setAttribute('data-theme', saved);
      saveTheme(this.storage, saved, new Date());
    }
  }

  toggle(): void {
    const next = nextTheme(this.theme());
    this.chosen.set(next);
    this.root.setAttribute('data-theme', next);
    saveTheme(this.storage, next, new Date());
  }
}
