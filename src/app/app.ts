import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav aria-label="Main" class="mx-auto flex max-w-xl gap-4 px-6 pt-6">
      <a
        routerLink="/"
        [routerLinkActiveOptions]="{ exact: true }"
        routerLinkActive="font-bold underline"
        ariaCurrentWhenActive="page"
        >Habits</a
      >
      <a routerLink="/calendar" routerLinkActive="font-bold underline" ariaCurrentWhenActive="page"
        >Calendar</a
      >
    </nav>
    <router-outlet />
  `,
})
export class App {}
