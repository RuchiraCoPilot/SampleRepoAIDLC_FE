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
import { Card } from '../shared/card';
import { Icon } from '../shared/icon';
import { AddHabitForm } from './add-habit-form';
import { HabitRow } from './habit-row';
import { HabitStore } from './habit-store';
import { localDateKeyToDate } from './local-date';
import { TodayProgressCard } from './today-progress-card';

@Component({
  selector: 'app-habits-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AddHabitForm, HabitRow, DatePipe, Card, Icon, TodayProgressCard],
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
