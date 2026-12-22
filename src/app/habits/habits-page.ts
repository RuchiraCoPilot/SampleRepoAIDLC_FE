import { DatePipe } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injector,
  viewChild,
} from '@angular/core';
import { AddHabitForm } from './add-habit-form';
import { HabitRow } from './habit-row';
import { HabitStore } from './habit-store';
import { localDateKeyToDate } from './local-date';

@Component({
  selector: 'app-habits-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AddHabitForm, HabitRow, DatePipe],
  templateUrl: './habits-page.html',
})
export class HabitsPage {
  protected readonly store = inject(HabitStore);
  protected readonly todayDate = computed(() => localDateKeyToDate(this.store.today()));
  private readonly form = viewChild.required(AddHabitForm);
  private readonly injector = inject(Injector);

  protected onDeleteConfirmed(id: string): void {
    this.store.remove(id);
    afterNextRender(() => this.form().focus(), { injector: this.injector });
  }
}
