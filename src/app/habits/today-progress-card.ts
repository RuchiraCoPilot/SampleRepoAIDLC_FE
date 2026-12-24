import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Card } from '../shared/card';
import { Icon } from '../shared/icon';
import { ProgressBar } from '../shared/progress-bar';
import { HabitStore } from './habit-store';
import { countDoneToday, describeProgress, isAllDone } from './today-progress';

/** "Today" summary: how many habits are done, a progress bar, and a small celebration. */
@Component({
  selector: 'app-today-progress-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Card, Icon, ProgressBar],
  template: `
    <app-card>
      <div class="flex flex-col gap-2">
        <h2 class="text-sm font-bold text-muted">Today</h2>
        <p aria-live="polite" class="text-xl font-extrabold">{{ progressText() }}</p>
        <app-progress-bar [value]="done()" [max]="total()" [label]="barLabel()" />
        @if (allDone()) {
          <p class="flex items-center gap-2 font-bold text-accent motion-safe:animate-bounce-once">
            <app-icon name="sparkles" class="size-5" />
            All done for today!
          </p>
        }
      </div>
    </app-card>
  `,
})
export class TodayProgressCard {
  protected readonly store = inject(HabitStore);
  protected readonly done = computed(() => countDoneToday(this.store.habits(), this.store.today()));
  protected readonly total = computed(() => this.store.habits().length);
  protected readonly progressText = computed(() => describeProgress(this.done(), this.total()));
  protected readonly barLabel = computed(
    () => `${this.done()} of ${this.total()} habits done today`,
  );
  protected readonly allDone = computed(() => isAllDone(this.done(), this.total()));
}
