import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Icon } from '../shared/icon';
import { ThemeStore } from './theme-store';

/** The round header button that flips between the light and dark theme. */
@Component({
  selector: 'app-theme-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <button
      type="button"
      aria-label="Dark mode"
      class="grid size-11 place-items-center rounded-full"
      [class]="
        isDark() ? 'bg-accent text-on-accent' : 'border border-line text-muted hover:text-accent'
      "
      [attr.aria-pressed]="isDark()"
      (click)="store.toggle()"
    >
      @if (isDark()) {
        <app-icon name="moon" class="size-5" />
      } @else {
        <app-icon name="sun" class="size-5" />
      }
    </button>
  `,
})
export class ThemeToggle {
  protected readonly store = inject(ThemeStore);
  protected readonly isDark = computed(() => this.store.theme() === 'dark');
}
