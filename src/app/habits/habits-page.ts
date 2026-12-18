import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
  Injector,
  viewChild,
} from '@angular/core';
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
  private readonly form = viewChild.required(AddHabitForm);
  private readonly injector = inject(Injector);

  protected onDeleteConfirmed(id: string): void {
    this.store.remove(id);
    afterNextRender(() => this.form().focus(), { injector: this.injector });
  }
}
