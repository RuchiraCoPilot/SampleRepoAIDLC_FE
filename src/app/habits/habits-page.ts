import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AddHabitForm } from './add-habit-form';
import { HabitRow } from './habit-row';
import { HabitStore } from './habit-store';

@Component({
  selector: 'app-habits-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AddHabitForm, HabitRow],
  templateUrl: './habits-page.html',
})
export class HabitsPage {
  protected readonly store = inject(HabitStore);
}
