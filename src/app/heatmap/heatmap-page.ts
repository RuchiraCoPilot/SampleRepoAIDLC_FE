import { formatDate } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Habit } from '../habits/habit';
import { HabitStore } from '../habits/habit-store';
import { localDateKeyToDate, shiftDateKey } from '../habits/local-date';
import { Card } from '../shared/card';
import { Icon } from '../shared/icon';
import {
  buildHeatmapDays,
  buildHeatmapRows,
  buildMonthLabels,
  countDoneOn,
  HEATMAP_DAYS,
  HeatLevel,
  levelForCount,
} from './heatmap-grid';
import {
  describeActiveDays,
  describeBestDay,
  describeCount,
  describeDaysDone,
  describeHabitDay,
  NO_DAYS_DONE_TEXT,
} from './heatmap-labels';
import { summarizeHeatmap } from './heatmap-summary';

const SHADE_CLASSES: Readonly<Record<HeatLevel, string>> = {
  0: 'bg-heat-0',
  1: 'bg-heat-1',
  2: 'bg-heat-2',
  3: 'bg-heat-3',
};
const WEEKDAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', ''];
const LONG_DATE_FORMAT = 'EEEE, MMMM d, y';
const SHORT_DATE_FORMAT = 'EEE, MMM d, y';
const SUMMARY_DATE_FORMAT = 'EEE, MMM d';
/** Up and down move a day, left and right a week. */
const ARROW_OFFSETS: Readonly<Record<string, number>> = {
  ArrowUp: -1,
  ArrowDown: 1,
  ArrowLeft: -7,
  ArrowRight: 7,
};
const LOCALE = 'en-US';
const TODAY_RING_CLASSES = 'ring-2 ring-ink';

export interface HeatmapCell {
  date: string;
  level: HeatLevel;
  label: string;
  isToday: boolean;
}

interface HeatmapRow {
  weekdayLabel: string;
  cells: (HeatmapCell | null)[];
}

interface LegendItem {
  level: HeatLevel;
  text: string;
}

@Component({
  selector: 'app-heatmap-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Card, Icon],
  templateUrl: './heatmap-page.html',
})
export class HeatmapPage {
  protected readonly store = inject(HabitStore);
  protected readonly shadeClasses = SHADE_CLASSES;
  /** The habit id chosen in the picker; '' means all habits. */
  protected readonly selectedHabitId = signal('');

  protected readonly selectedHabit = computed<Habit | null>(
    () => this.store.habits().find((habit) => habit.id === this.selectedHabitId()) ?? null,
  );

  protected readonly rows = computed<HeatmapRow[]>(() =>
    buildHeatmapRows(this.store.today()).map((row, index) => ({
      weekdayLabel: WEEKDAY_LABELS[index],
      cells: row.map((date) => (date === null ? null : this.buildCell(date))),
    })),
  );

  protected readonly monthLabels = computed(() =>
    buildMonthLabels(buildHeatmapRows(this.store.today())),
  );

  private readonly habitsInView = computed<readonly Habit[]>(() => {
    const habit = this.selectedHabit();
    return habit === null ? this.store.habits() : [habit];
  });

  private readonly summary = computed(() =>
    summarizeHeatmap(buildHeatmapDays(this.store.today()), this.habitsInView()),
  );

  protected readonly summaryLines = computed<string[]>(() => {
    const { activeDays, bestDay } = this.summary();
    if (bestDay === null) {
      return [NO_DAYS_DONE_TEXT];
    }
    if (this.selectedHabit() !== null) {
      return [describeDaysDone(activeDays, HEATMAP_DAYS)];
    }
    const day = formatDate(localDateKeyToDate(bestDay.date), SUMMARY_DATE_FORMAT, LOCALE);
    return [
      describeActiveDays(activeDays, HEATMAP_DAYS),
      describeBestDay(day, bestDay.done, this.store.habits().length),
    ];
  });

  protected readonly legend = computed<LegendItem[]>(() =>
    this.selectedHabit() === null
      ? [
          { level: 0, text: 'None' },
          { level: 1, text: 'Some' },
          { level: 2, text: 'Most' },
          { level: 3, text: 'All' },
        ]
      : [
          { level: 0, text: 'Not done' },
          { level: 3, text: 'Done' },
        ],
  );

  /** The day with the single Tab stop; arrow keys move it. */
  protected readonly focusedDate = signal(this.store.today());
  protected readonly hoveredDate = signal<string | null>(null);
  private readonly dayCells = viewChildren<ElementRef<HTMLElement>>('dayCell');

  protected readonly details = computed(() =>
    this.describeDay(this.hoveredDate() ?? this.focusedDate(), SHORT_DATE_FORMAT),
  );

  protected onKeydown(event: KeyboardEvent): void {
    const offset = ARROW_OFFSETS[event.key];
    if (offset === undefined || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    event.preventDefault();
    const target = shiftDateKey(this.focusedDate(), offset);
    const firstDay = shiftDateKey(this.store.today(), -(HEATMAP_DAYS - 1));
    if (target < firstDay || target > this.store.today()) {
      return;
    }
    this.focusedDate.set(target);
    this.dayCells()
      .find((cell) => cell.nativeElement.dataset['date'] === target)
      ?.nativeElement.focus();
  }

  protected cellClasses(cell: HeatmapCell): string {
    const shade = SHADE_CLASSES[cell.level];
    return cell.isToday ? `${shade} ${TODAY_RING_CLASSES}` : shade;
  }

  private describeDay(date: string, dateFormat: string): string {
    const day = formatDate(localDateKeyToDate(date), dateFormat, LOCALE);
    const habit = this.selectedHabit();
    if (habit === null) {
      return `${day}: ${describeCount(countDoneOn(date, this.store.habits()), this.store.habits().length)}`;
    }
    return `${day}: ${describeHabitDay(habit.name, habit.completedDates.includes(date))}`;
  }

  private buildCell(date: string): HeatmapCell {
    const habit = this.selectedHabit();
    const habits = this.store.habits();
    const level: HeatLevel =
      habit === null
        ? levelForCount(countDoneOn(date, habits), habits.length)
        : habit.completedDates.includes(date)
          ? 3
          : 0;
    return {
      date,
      level,
      label: this.describeDay(date, LONG_DATE_FORMAT),
      isToday: date === this.store.today(),
    };
  }
}
