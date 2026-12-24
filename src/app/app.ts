import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Icon } from './shared/icon';
import { ThemeToggle } from './theme/theme-toggle';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, ThemeToggle],
  template: `
    <header class="mx-auto flex max-w-xl flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-6 sm:px-6">
      <span class="flex w-full items-center gap-2 text-lg font-extrabold sm:w-auto">
        <app-icon name="logo" class="size-7 text-accent" />
        Habit Tracker
      </span>
      <nav aria-label="Main" class="flex gap-2 text-muted sm:ml-auto">
        <a
          routerLink="/"
          [routerLinkActiveOptions]="{ exact: true }"
          routerLinkActive="bg-accent text-on-accent font-bold"
          ariaCurrentWhenActive="page"
          class="rounded-full px-4 py-2 font-medium"
          >Habits</a
        >
        <a
          routerLink="/calendar"
          routerLinkActive="bg-accent text-on-accent font-bold"
          ariaCurrentWhenActive="page"
          class="rounded-full px-4 py-2 font-medium"
          >Calendar</a
        >
      </nav>
      <app-theme-toggle class="ml-auto sm:ml-0" />
    </header>
    <router-outlet />
  `,
})
export class App {}
