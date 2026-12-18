import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { HABIT_STORAGE } from './habits/habit-store';
import { createMemoryStorage } from './habits/testing/memory-storage';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{ provide: HABIT_STORAGE, useValue: createMemoryStorage() }],
    }).compileComponents();
  });

  it('shows the habits page', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-habits-page')).not.toBeNull();
    expect(compiled.querySelector('h1')?.textContent).toContain('Habits');
  });
});
