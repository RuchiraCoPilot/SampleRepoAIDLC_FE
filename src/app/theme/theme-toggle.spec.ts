import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HABIT_STORAGE } from '../habits/habit-store';
import { createMemoryStorage, MemoryStorage } from '../habits/testing/memory-storage';
import { loadTheme } from './theme-preference';
import { ThemeToggle } from './theme-toggle';

async function createToggle(): Promise<{
  fixture: ComponentFixture<ThemeToggle>;
  storage: MemoryStorage;
}> {
  const storage = createMemoryStorage();
  TestBed.configureTestingModule({ providers: [{ provide: HABIT_STORAGE, useValue: storage }] });
  const fixture = TestBed.createComponent(ThemeToggle);
  await fixture.whenStable();
  return { fixture, storage };
}

function button(fixture: ComponentFixture<ThemeToggle>): HTMLButtonElement {
  return (fixture.nativeElement as HTMLElement).querySelector('button') as HTMLButtonElement;
}

function icon(fixture: ComponentFixture<ThemeToggle>): string | null | undefined {
  return (fixture.nativeElement as HTMLElement).querySelector('app-icon')?.getAttribute('name');
}

describe('ThemeToggle', () => {
  afterEach(() => document.documentElement.removeAttribute('data-theme'));

  it('is a native button named "Dark mode", not pressed with a sun in light mode', async () => {
    const { fixture } = await createToggle();
    expect(button(fixture).type).toBe('button');
    expect(button(fixture).getAttribute('aria-label')).toBe('Dark mode');
    expect(button(fixture).getAttribute('aria-pressed')).toBe('false');
    expect(icon(fixture)).toBe('sun');
  });

  it('flips to pressed with a moon and a filled button, and saves the choice', async () => {
    const { fixture, storage } = await createToggle();
    button(fixture).click();
    await fixture.whenStable();
    expect(button(fixture).getAttribute('aria-pressed')).toBe('true');
    expect(icon(fixture)).toBe('moon');
    expect(button(fixture).classList).toContain('bg-accent');
    expect(loadTheme(storage, new Date())).toBe('dark');
    button(fixture).click();
    await fixture.whenStable();
    expect(button(fixture).getAttribute('aria-pressed')).toBe('false');
    expect(icon(fixture)).toBe('sun');
    expect(button(fixture).classList).not.toContain('bg-accent');
  });
});
